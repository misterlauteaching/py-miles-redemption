import { useEffect, useState } from "react";
import { ref, push, set } from "firebase/database";
import {
  X,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ShoppingBag,
  Minus,
  Plus,
} from "lucide-react";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function CartDrawer({
  isOpen,
  onClose,
  cart,
  onUpdateQty,
  onClearCart,
  t,
}) {
  const { studentInfo, availablePoints } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const totalPoints = cart.reduce((sum, item) => sum + item.points * item.qty, 0);
  const exceedsPoints = totalPoints > availablePoints;
  const usagePercent =
    availablePoints > 0 ? Math.min(100, Math.round((totalPoints / availablePoints) * 100)) : totalPoints > 0 ? 100 : 0;

  const handleCheckout = async () => {
    setMessage(null);

    if (cart.length === 0) return;

    // Automatic rejection if required points exceed possessed/available points
    if (exceedsPoints) {
      setMessage({
        type: "error",
        text:
          t?.insufficientPoints ||
          `Order rejected: You need ${totalPoints} Silver Miles, but only have ${availablePoints} available.`,
      });
      return;
    }

    setSubmitting(true);
    try {
      const orderNumber = `PYM-${new Date().getFullYear()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;
      const ordersRef = ref(db, "orders");
      const newOrderRef = push(ordersRef);

      await set(newOrderRef, {
        orderNumber,
        studentId: studentInfo.studentId,
        chName: studentInfo.chName,
        items: cart.map((c) => ({
          id: c.id,
          name: c.name,
          points: c.points,
          qty: c.qty,
        })),
        totalPoints,
        status: "pending", // pending -> approved -> completed
        createdAt: new Date().toISOString(),
      });

      onClearCart();
      setMessage({
        type: "success",
        text: `${orderNumber} · ${
          t?.orderSubmitted || 'Order submitted! Track it in "My Orders".'
        }`,
      });
    } catch (err) {
      setMessage({
        type: "error",
        text: `Failed to submit order: ${err.message}`,
      });
    }
    setSubmitting(false);
  };

  return (
    <div
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-50 flex justify-end transition-opacity duration-300 ${
        isOpen
          ? "opacity-100 pointer-events-auto"
          : "opacity-0 pointer-events-none"
      }`}
    >
      {/* Frosted Scrim */}
      <div
        className="absolute inset-0 bg-ink/35 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Slide-Over Frosted Glass Drawer */}
      <aside
        role="dialog"
        aria-modal={isOpen}
        aria-label={t?.cartTitle || "Your Cart"}
        className={`relative z-10 w-full max-w-md h-full bg-white/90 backdrop-blur-2xl border-l border-white/80 shadow-[-16px_0_48px_rgba(20,34,56,0.14)] flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-border-warm/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={20} className="text-gold" />
            <h2 className="font-serif text-xl font-bold text-ink">
              {t?.cartTitle || "Your Cart"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-9 h-9 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-ivory-deep/70 active:scale-95 transition-all"
          >
            <X size={19} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {message && (
            <div
              className={`rounded-2xl px-4 py-3 flex items-start gap-2.5 text-sm border ${
                message.type === "error"
                  ? "bg-red-50/90 border-red-200 text-red-700"
                  : "bg-emerald-50/90 border-emerald-200 text-emerald-800"
              }`}
            >
              {message.type === "error" ? (
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {cart.length === 0 ? (
            <div className="py-16 text-center flex flex-col items-center gap-2.5">
              <div className="w-14 h-14 rounded-2xl bg-ivory-deep/75 flex items-center justify-center text-ink-muted">
                <ShoppingBag size={26} strokeWidth={1.6} />
              </div>
              <p className="font-medium text-ink-soft">
                {t?.emptyCart || "Your cart is empty."}
              </p>
              <p className="text-xs text-ink-muted max-w-[240px]">
                {t?.emptyCartHint ||
                  "Browse the storefront to add rewards to your cart."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-ivory/75 border border-border-warm/80 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <h4 className="font-serif font-semibold text-sm text-ink truncate">
                      {item.name}
                    </h4>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {item.points} {t?.eachUnit || "PY Miles each"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => onUpdateQty(item.id, item.qty - 1)}
                      className="w-8 h-8 rounded-lg bg-white border border-border-warm flex items-center justify-center text-ink hover:border-gold/60 active:scale-95 transition-all"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-6 text-center text-sm font-bold tabular-nums text-ink">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={item.qty >= item.stock}
                      onClick={() => onUpdateQty(item.id, item.qty + 1)}
                      className="w-8 h-8 rounded-lg bg-white border border-border-warm flex items-center justify-center text-ink hover:border-gold/60 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      <Plus size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label="Remove item"
                      onClick={() => onUpdateQty(item.id, 0)}
                      className="ml-1 w-8 h-8 rounded-lg bg-red-50/80 border border-red-200/80 flex items-center justify-center text-red-600 hover:bg-red-100 active:scale-95 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-5 border-t border-border-warm/80 bg-ivory/65 space-y-3.5">
          {/* Balance Utilization Meter */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>{t?.availablePoints || "Available PY Miles"}</span>
              <strong className="font-semibold text-ink tabular-nums">
                {availablePoints} {t?.silverMiles || "PY Miles"}
              </strong>
            </div>
            <div className="h-1.5 w-full rounded-full bg-border-warm/80 overflow-hidden">
              <div
                style={{ width: `${usagePercent}%` }}
                className={`h-full rounded-full transition-all duration-300 ${
                  exceedsPoints ? "bg-red-500" : "bg-gold"
                }`}
              />
            </div>
            <div className="flex items-center justify-between text-sm pt-0.5">
              <span className="font-medium text-ink">
                {t?.cartTotal || "Cart Total"}
              </span>
              <strong
                className={`text-base font-bold tabular-nums ${
                  exceedsPoints ? "text-red-600" : "text-ink"
                }`}
              >
                {totalPoints} {t?.silverMiles || "PY Miles"}
              </strong>
            </div>
          </div>

          {exceedsPoints && (
            <p className="text-xs font-medium text-red-600 flex items-center gap-1.5">
              <AlertCircle size={14} className="shrink-0" />
              <span>
                {t?.insufficientPoints ||
                  "Insufficient PY Miles. Remove items to proceed."}
              </span>
            </p>
          )}

          <button
            type="button"
            disabled={cart.length === 0 || exceedsPoints || submitting}
            onClick={handleCheckout}
            className="w-full rounded-xl bg-ink py-3.5 px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(20,34,56,0.2)] hover:bg-gold active:scale-[0.98] disabled:bg-ink-muted/35 disabled:shadow-none disabled:cursor-not-allowed transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
          >
            {submitting
              ? t?.submitting || "Submitting..."
              : t?.submitOrder || "Submit Redemption Order"}
          </button>
        </div>
      </aside>
    </div>
  );
}