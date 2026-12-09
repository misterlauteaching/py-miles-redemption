import { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { ShoppingCart, LogOut, Award, ShieldCheck, Store, ClipboardList, Globe } from "lucide-react";
import { db } from "./firebase";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { translations } from "./translations";
import Storefront from "./components/Storefront";
import CartDrawer from "./components/CartDrawer";
import MyOrders from "./components/MyOrders";
import AdminPanel from "./components/AdminPanel";

function MainApp() {
  const { user, studentInfo, availablePoints, isAdmin, loading, authError, login, logout } = useAuth();
  const [gifts, setGifts] = useState([]);
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [view, setView] = useState("store");
  const [lang, setLang] = useState("zh"); // Default: Traditional Chinese

  const t = translations[lang];
  const toggleLang = () => setLang((prev) => (prev === "zh" ? "en" : "zh"));

  useEffect(() => {
    const giftsRef = ref(db, "gifts");
    const unsubscribe = onValue(giftsRef, (snapshot) => {
      const data = snapshot.val() || {};
      const list = Object.entries(data).map(([id, val]) => ({ id, ...val }));
      setGifts(list);
    });
    return () => unsubscribe();
  }, []);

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
    return <div className="center-screen">{t.loading}</div>;
  }

  if (!user) {
    return (
      <div className="center-screen login-bg">
        <div className="login-card">
          <button className="lang-pill login-lang" onClick={toggleLang}>
            <Globe size={14} /> {lang === "zh" ? "EN" : "繁中"}
          </button>
          <Award size={48} className="login-icon" />
          <h1>{t.loginTitle}</h1>
          <p>{t.loginDesc}</p>
          {authError && <div className="alert error">{authError}</div>}
          <button className="login-btn" onClick={login}>
            {t.loginBtn}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="navbar">
        <div className="nav-brand">
          <Award size={24} />
          <span>{t.brand}</span>
        </div>

        <nav className="nav-links">
          <button
            className={`nav-btn ${view === "store" ? "active" : ""}`}
            onClick={() => setView("store")}
          >
            <Store size={16} /> {t.storefront}
          </button>
          <button
            className={`nav-btn ${view === "orders" ? "active" : ""}`}
            onClick={() => setView("orders")}
          >
            <ClipboardList size={16} /> {t.myOrders}
          </button>
          {isAdmin && (
            <button
              className={`nav-btn ${view === "admin" ? "active" : ""}`}
              onClick={() => setView("admin")}
            >
              <ShieldCheck size={16} /> {t.adminPanel}
            </button>
          )}
        </nav>

        <div className="nav-user">
          <button className="lang-pill" onClick={toggleLang} title="Switch Language">
            <Globe size={14} /> {lang === "zh" ? "EN" : "繁中"}
          </button>

          <div className="points-pill" title={`School Balance: ${studentInfo.silverRemain}`}>
            <span>{studentInfo.chName || studentInfo.studentId}</span>
            <strong>{availablePoints} {t.silverMiles}</strong>
          </div>

          <button className="cart-btn" onClick={() => setIsCartOpen(true)}>
            <ShoppingCart size={20} />
            {totalCartItems > 0 && <span className="cart-badge">{totalCartItems}</span>}
          </button>

          <button className="icon-btn" onClick={logout} title="Sign Out">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="main-content">
        {view === "store" && (
          <Storefront gifts={gifts} cart={cart} onAddToCart={handleAddToCart} t={t} />
        )}
        {view === "orders" && <MyOrders t={t} />}
        {view === "admin" && isAdmin && <AdminPanel gifts={gifts} t={t} />}
      </main>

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