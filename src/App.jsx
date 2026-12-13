import { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import {
  ShoppingCart,
  LogOut,
  Award,
  ShieldCheck,
  Store,
  ClipboardList,
  Globe,
  CheckCircle2,
  AlertCircle,
  BellRing,
  MapPin,
  X,
} from "lucide-react";
import { db } from "./firebase";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { translations } from "./translations";
import Storefront from "./components/Storefront";
import CartDrawer from "./components/CartDrawer";
import MyOrders from "./components/MyOrders";
import AdminPanel from "./components/AdminPanel";
import { sortGifts } from "./giftCategories";

function getSeenHandledMap(studentId) {
  if (!studentId) return {};
  try {
    const raw = localStorage.getItem(`pymiles_seen_handled_${studentId}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveSeenHandledMap(studentId, map) {
  if (!studentId) return;
  try {
    localStorage.setItem(
      `pymiles_seen_handled_${studentId}`,
      JSON.stringify(map)
    );
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

function MainApp() {
  const {
    user,
    studentInfo,
    pendingPoints,
    availablePoints,
    isAdmin,
    loading,
    authError,
    login,
    logout,
  } = useAuth();
  const [gifts, setGifts] = useState([]);
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [view, setView] = useState("store");
  const [ordersTab, setOrdersTab] = useState("pending");
  const [lang, setLang] = useState("zh"); // Default: Traditional Chinese
  const [scrolled, setScrolled] = useState(false);
  const [cartPopKey, setCartPopKey] = useState(0);
  const [toast, setToast] = useState(null);
  const [handledCount, setHandledCount] = useState(0);
  const [handledPopupOrders, setHandledPopupOrders] = useState([]);

  const t = translations[lang];
  const toggleLang = () => setLang((prev) => (prev === "zh" ? "en" : "zh"));

  useEffect(() => {
    const giftsRef = ref(db, "gifts");
    const unsubscribe = onValue(giftsRef, (snapshot) => {
      const data = snapshot.val() || {};
      const list = Object.entries(data).map(([id, val]) => ({ id, ...val }));
      // Display order: type of goods first, then PY miles ascending.
      setGifts(sortGifts(list));
    });
    return () => unsubscribe();
  }, []);

  // Watch student's orders for newly handled ("approved") orders to trigger pop-up notification
  useEffect(() => {
    if (!studentInfo.studentId) return;

    const ordersRef = ref(db, "orders");
    const unsubscribe = onValue(ordersRef, (snapshot) => {
      const data = snapshot.val() || {};
      const handled = Object.entries(data)
        .map(([id, val]) => ({ id, ...val }))
        .filter(
          (o) =>
            o.studentId === studentInfo.studentId && o.status === "approved"
        )
        .sort(
          (a, b) =>
            new Date(b.handledAt || b.createdAt) -
            new Date(a.handledAt || a.createdAt)
        );

      setHandledCount(handled.length);

      const seenMap = getSeenHandledMap(studentInfo.studentId);
      const unseen = handled.filter((o) => {
        const token = o.handledAt || "approved";
        return seenMap[o.id] !== token;
      });
      setHandledPopupOrders(unseen);
    });

    return () => unsubscribe();
  }, [studentInfo.studentId]);

  const activeHandledCount = studentInfo.studentId ? handledCount : 0;
  const activePopupOrders = studentInfo.studentId ? handledPopupOrders : [];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(timer);
  }, [toast]);

  const acknowledgeHandledPopup = (goToOrders = false) => {
    if (studentInfo.studentId && activePopupOrders.length > 0) {
      const seenMap = getSeenHandledMap(studentInfo.studentId);
      activePopupOrders.forEach((o) => {
        seenMap[o.id] = o.handledAt || "approved";
      });
      saveSeenHandledMap(studentInfo.studentId, seenMap);
    }
    setHandledPopupOrders([]);
    if (goToOrders) {
      setOrdersTab("approved");
      setView("orders");
    }
  };

  useEffect(() => {
    if (activePopupOrders.length === 0) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") acknowledgeHandledPopup(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePopupOrders, studentInfo.studentId]);

  const handleAddToCart = (gift, qtyToAdd = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === gift.id);
      if (existing) {
        const newQty = Math.min(gift.stock, existing.qty + qtyToAdd);
        return prev.map((item) =>
          item.id === gift.id ? { ...item, qty: newQty } : item
        );
      }
      return [...prev, { ...gift, qty: Math.min(gift.stock, qtyToAdd) }];
    });
    setCartPopKey((k) => k + 1);
    setToast({
      id: Date.now(),
      text: `${t.addedToast} · ${gift.name} × ${qtyToAdd}`,
    });
  };

  const handleUpdateQty = (giftId, newQty) => {
    if (newQty <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== giftId));
    } else {
      setCart((prev) =>
        prev.map((item) => (item.id === giftId ? { ...item, qty: newQty } : item))
      );
    }
  };

  const handleClearCart = () => setCart([]);
  const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6">
        <div className="glass-surface rounded-3xl px-8 py-7 flex flex-col items-center gap-4 animate-modal-in">
          <div className="w-12 h-12 rounded-2xl bg-gold-soft/90 border border-gold/25 flex items-center justify-center text-gold shadow-sm">
            <Award size={26} className="animate-pulse" />
          </div>
          <p className="text-sm font-medium tracking-wide text-ink-soft">
            {t.loading}
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-5 sm:p-8 relative overflow-hidden">
        {/* Soft decorative ambient rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden"
        >
          <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[540px] h-[540px] rounded-full bg-gold/10 blur-3xl" />
          <div className="absolute -bottom-32 -right-24 w-[420px] h-[420px] rounded-full bg-ink/5 blur-3xl" />
        </div>

        <div className="glass-surface relative z-10 w-full max-w-md rounded-3xl p-7 sm:p-10 text-center animate-modal-in">
          <button
            type="button"
            className="glass-pill absolute top-5 right-5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-ink-soft hover:bg-white/95 hover:text-ink transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            onClick={toggleLang}
            title={t.switchLanguage}
          >
            <Globe size={13} />
            <span>{lang === "zh" ? "EN" : "繁中"}</span>
          </button>

          <div className="mx-auto mt-3 mb-5 w-16 h-16 rounded-2xl bg-gradient-to-br from-gold-soft to-white border border-gold/30 flex items-center justify-center text-gold shadow-[0_8px_24px_rgba(182,141,64,0.18)]">
            <Award size={32} strokeWidth={1.8} />
          </div>

          <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-gold mb-2">
            {t.schoolName}
          </p>

          <h1 className="font-serif text-2xl sm:text-[28px] font-bold tracking-tight text-ink leading-snug">
            {t.loginTitle}
          </h1>

          <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-ink-muted max-w-sm mx-auto">
            {t.loginDesc}
          </p>

          {authError && (
            <div className="mt-5 flex items-start gap-2.5 text-left rounded-xl bg-red-50/90 border border-red-200/80 px-3.5 py-3 text-xs sm:text-sm text-red-700">
              <AlertCircle size={17} className="shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={login}
            className="mt-7 w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-ink px-6 py-4 text-base font-semibold text-white tracking-wide shadow-[0_10px_24px_rgba(20,34,56,0.22)] hover:bg-ink-hover hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(20,34,56,0.28)] active:translate-y-0 active:scale-[0.98] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
          >
            {t.loginBtn}
          </button>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "store", label: t.storefront, icon: Store, badge: 0 },
    {
      id: "orders",
      label: t.myOrders,
      icon: ClipboardList,
      badge: activeHandledCount,
    },
    ...(isAdmin
      ? [{ id: "admin", label: t.adminPanel, icon: ShieldCheck, badge: 0 }]
      : []),
  ];

  const orderNumbersText = activePopupOrders
    .map((o) => o.orderNumber)
    .join(", ");
  const popupBodyText =
    activePopupOrders.length === 1
      ? t.orderHandledSingle.replace(
          "{orderNumber}",
          activePopupOrders[0].orderNumber
        )
      : t.orderHandledMultiple
          .replace("{count}", String(activePopupOrders.length))
          .replace("{orderNumbers}", orderNumbersText);

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Scroll-Aware Frosted Glass Header */}
      <header
        className={`sticky top-0 z-30 transition-all duration-300 ${
          scrolled
            ? "bg-white/82 backdrop-blur-xl border-b border-border-warm/90 shadow-[0_6px_24px_rgba(20,34,56,0.06)]"
            : "bg-white/55 backdrop-blur-md border-b border-border-warm/50"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setView("store")}
            className="flex items-center gap-2.5 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded-xl pr-1"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold-soft to-white border border-gold/30 flex items-center justify-center text-gold shadow-xs group-hover:scale-105 transition-transform duration-200">
              <Award size={20} strokeWidth={2} />
            </span>
            <span className="font-serif text-base sm:text-lg font-bold tracking-tight text-ink truncate">
              {t.brand}
            </span>
          </button>

          {/* Desktop Segmented Navigation */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1 p-1 rounded-2xl bg-ivory/80 border border-border-warm/80"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                    isActive
                      ? "bg-white text-ink font-semibold shadow-[0_2px_8px_rgba(20,34,56,0.08)] ring-1 ring-border-warm/80"
                      : "text-ink-muted hover:text-ink hover:bg-white/60"
                  }`}
                >
                  <Icon size={16} className={isActive ? "text-gold" : ""} />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-gold text-white text-[11px] font-bold tabular-nums inline-flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utility Cluster */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              className="glass-pill inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-semibold text-ink-soft hover:bg-white hover:text-ink transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              onClick={toggleLang}
              title={t.switchLanguage}
            >
              <Globe size={13} />
              <span>{lang === "zh" ? "EN" : "繁中"}</span>
            </button>

            {/* Balance Pill (Desktop / Tablet) */}
            <div
              className="hidden sm:flex items-center gap-2 rounded-full bg-ivory/90 border border-border-warm px-3.5 py-1.5 text-xs"
              title={`School Balance: ${studentInfo.silverRemain}`}
            >
              <span className="text-ink-muted font-medium max-w-[110px] truncate">
                {studentInfo.chName || studentInfo.studentId}
              </span>
              <span className="h-3.5 w-px bg-border-warm" />
              <strong className="font-bold text-gold tabular-nums">
                {availablePoints} {t.silverMiles}
              </strong>
            </div>

            {/* Cart Button */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={t.cartTitle}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-xl bg-ink text-white shadow-sm hover:bg-ink-hover active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
            >
              <ShoppingCart size={18} />
              {totalCartItems > 0 && (
                <span
                  key={cartPopKey}
                  className="animate-badge-pop absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1.5 rounded-full bg-gold text-white text-[11px] font-bold tabular-nums flex items-center justify-center ring-2 ring-white shadow-xs"
                >
                  {totalCartItems}
                </span>
              )}
            </button>

            {/* Sign Out */}
            <button
              type="button"
              onClick={logout}
              title={t.signOut}
              aria-label={t.signOut}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-ink-muted hover:text-ink hover:bg-ivory-deep/60 active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 md:pb-14">
        {view === "store" && (
          <Storefront
            gifts={gifts}
            cart={cart}
            onAddToCart={handleAddToCart}
            studentInfo={studentInfo}
            availablePoints={availablePoints}
            pendingPoints={pendingPoints}
            t={t}
          />
        )}
        {view === "orders" && (
          <MyOrders
            t={t}
            activeTab={ordersTab}
            onTabChange={setOrdersTab}
          />
        )}
        {view === "admin" && isAdmin && <AdminPanel gifts={gifts} t={t} />}
      </main>

      {/* Mobile Floating Glass Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-3 inset-x-4 z-30 glass-surface rounded-2xl p-1.5 flex items-center justify-around gap-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2 px-2 rounded-xl text-[11px] font-medium transition-all duration-200 active:scale-95 ${
                isActive
                  ? "bg-ink text-white shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <div className="relative">
                <Icon size={17} className={isActive ? "text-gold-soft" : ""} />
                {item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-gold text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Floating Add-to-Cart Toast */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="animate-toast-in fixed bottom-20 md:bottom-6 left-1/2 z-40 glass-surface rounded-full px-4 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-medium text-ink max-w-[90vw]"
        >
          <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
          <span className="truncate">{toast.text}</span>
        </div>
      )}

      {/* Order Handled Notification Pop-up */}
      {activePopupOrders.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-handled-title"
          className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
          onClick={() => acknowledgeHandledPopup(false)}
        >
          <div
            className="glass-surface w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-border-warm/80 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-gold-soft border border-gold/30 flex items-center justify-center text-gold">
                  <BellRing size={17} />
                </span>
                <h2
                  id="order-handled-title"
                  className="font-serif text-lg font-bold text-ink"
                >
                  {t.orderHandledTitle}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => acknowledgeHandledPopup(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-ivory-deep/70 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm sm:text-[15px] leading-relaxed text-ink">
                {popupBodyText}
              </p>

              {/* Show pick-up details preview from teacher if provided */}
              {activePopupOrders.some((o) => o.pickupMessage) && (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {activePopupOrders
                    .filter((o) => o.pickupMessage)
                    .map((o) => (
                      <div
                        key={o.id}
                        className="rounded-2xl bg-gold-soft/55 border border-gold/30 px-4 py-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-gold-deep">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin size={13} />
                            {t.pickupDetails}
                          </span>
                          <span className="tabular-nums text-ink-muted">
                            {o.orderNumber}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-ink whitespace-pre-line leading-relaxed">
                          {o.pickupMessage}
                        </p>
                      </div>
                    ))}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => acknowledgeHandledPopup(false)}
                  className="sm:flex-1 glass-pill rounded-xl py-3 px-4 text-sm font-semibold text-ink-soft hover:bg-white hover:text-ink active:scale-[0.98] transition-all"
                >
                  {t.dismissBtn}
                </button>
                <button
                  type="button"
                  onClick={() => acknowledgeHandledPopup(true)}
                  className="sm:flex-1 rounded-xl bg-ink py-3 px-4 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(20,34,56,0.2)] hover:bg-gold active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
                >
                  {t.checkOrdersBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateQty}
        onClearCart={handleClearCart}
        t={t}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}