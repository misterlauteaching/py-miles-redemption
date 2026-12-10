import { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import {
  Clock,
  CheckCircle,
  PackageCheck,
  ClipboardList,
  MapPin,
  XCircle,
} from "lucide-react";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import RevealOnScroll from "./RevealOnScroll";

const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-800 border-amber-200/80",
  approved: "bg-sky-50 text-sky-800 border-sky-200/80",
  completed: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
  rejected: "bg-red-50 text-red-800 border-red-200/80",
};

export default function MyOrders({ t, activeTab, onTabChange }) {
  const { studentInfo } = useAuth();
  const [orders, setOrders] = useState([]);
  const [internalTab, setInternalTab] = useState("pending");

  const tab = activeTab ?? internalTab;
  const setTab = (next) => {
    setInternalTab(next);
    if (onTabChange) onTabChange(next);
  };

  useEffect(() => {
    if (!studentInfo.studentId) return;

    const ordersRef = ref(db, "orders");
    const unsubscribe = onValue(ordersRef, (snapshot) => {
      const data = snapshot.val() || {};
      const myOrders = Object.entries(data)
        .map(([id, val]) => ({ id, ...val }))
        .filter((o) => o.studentId === studentInfo.studentId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setOrders(myOrders);
    });

    return () => unsubscribe();
  }, [studentInfo.studentId]);

  const filteredOrders = orders.filter((o) => o.status === tab);
  const hasRejected = orders.some((o) => o.status === "rejected");

  const tabs = [
    { id: "pending", label: t?.pending || "Pending", icon: Clock },
    {
      id: "approved",
      label: t?.approved || "Handled, to be collected",
      icon: CheckCircle,
    },
    { id: "completed", label: t?.completed || "Completed", icon: PackageCheck },
    ...(hasRejected
      ? [{ id: "rejected", label: t?.rejected || "Rejected", icon: XCircle }]
      : []),
  ];

  const getStatusLabel = (status) => {
    if (status === "pending") return t?.pending || "PENDING";
    if (status === "approved")
      return t?.approved || "Handled, to be collected";
    if (status === "completed") return t?.completed || "COMPLETED";
    if (status === "rejected") return t?.rejected || "REJECTED";
    return status.toUpperCase();
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <RevealOnScroll>
        <div className="space-y-1">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            {t?.ordersTitle || "My Redemption Orders"}
          </h1>
          <p className="text-sm text-ink-muted">
            {t?.ordersSubtitle ||
              "Track pending approvals, ready pickups, and past redemptions."}
          </p>
        </div>
      </RevealOnScroll>

      {/* Glass Status Tabs */}
      <div
        role="tablist"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {tabs.map((item) => {
          const Icon = item.icon;
          const count = orders.filter((o) => o.status === item.id).length;
          const isActive = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setTab(item.id)}
              className={`shrink-0 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                isActive
                  ? "bg-ink text-white shadow-[0_6px_16px_rgba(20,34,56,0.18)]"
                  : "glass-pill text-ink-soft hover:bg-white hover:text-ink"
              }`}
            >
              <Icon size={16} className={isActive ? "text-gold-soft" : ""} />
              <span>{item.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                  isActive
                    ? "bg-white/15 text-gold-soft"
                    : "bg-ivory-deep text-ink-muted"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Orders Grid */}
      {filteredOrders.length === 0 ? (
        <div className="glass-card rounded-3xl py-16 px-6 text-center flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-ivory-deep/75 flex items-center justify-center text-ink-muted">
            <ClipboardList size={26} strokeWidth={1.6} />
          </div>
          <p className="text-sm font-medium text-ink-muted">
            {t?.noOrdersYet || `No ${tab} orders yet.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredOrders.map((order, idx) => (
            <RevealOnScroll key={order.id} delay={(idx % 6) * 50}>
              <article className="glass-card rounded-2xl p-5 flex flex-col h-full">
                <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-border-warm/70">
                  <div>
                    <strong className="font-serif text-base font-bold text-ink tracking-tight">
                      {order.orderNumber}
                    </strong>
                    <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                      {new Date(order.createdAt).toLocaleDateString()}
                      {order.handledAt && order.status === "approved" && (
                        <>
                          {" "}
                          · {t?.handledAtLabel || "Handled"}{" "}
                          {new Date(order.handledAt).toLocaleDateString()}
                        </>
                      )}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${
                      STATUS_STYLES[order.status] ||
                      "bg-ivory-deep text-ink-soft border-border-warm"
                    }`}
                  >
                    {getStatusLabel(order.status)}
                  </span>
                </div>

                <ul className="py-3.5 space-y-2 flex-1">
                  {order.items?.map((item, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="text-ink-soft">
                        {item.name}{" "}
                        <span className="text-ink-muted font-medium">
                          × {item.qty}
                        </span>
                      </span>
                      <span className="text-xs font-semibold text-ink-muted tabular-nums shrink-0">
                        {item.points * item.qty} {t?.silverMiles || "PY Miles"}
                      </span>
                    </li>
                  ))}
                </ul>

                {order.pickupMessage && (
                  <div className="mb-3.5 rounded-xl bg-gold-soft/55 border border-gold/30 px-3.5 py-2.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.08em] font-semibold text-gold-deep">
                      <MapPin size={13} className="shrink-0" />
                      <span>{t?.pickupDetails || "Pick-up Details"}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-ink leading-relaxed whitespace-pre-line">
                      {order.pickupMessage}
                    </p>
                  </div>
                )}

                <div className="pt-3 border-t border-border-warm/70 flex items-center justify-between text-sm">
                  <span className="text-ink-muted font-medium">
                    {t?.orderTotal || "Total"}
                  </span>
                  <strong className="font-bold text-ink tabular-nums">
                    {order.totalPoints} {t?.silverMiles || "PY Miles"}
                  </strong>
                </div>
              </article>
            </RevealOnScroll>
          ))}
        </div>
      )}
    </div>
  );
}