import { useState } from "react";
import { ref, push, set } from "firebase/database";
import { X, Trash2, AlertCircle, CheckCircle2 } from "lucide-react";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function CartDrawer({ isOpen, onClose, cart, onUpdateQty, onClearCart }) {
  const { studentInfo, availablePoints } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  if (!isOpen) return null;

  const totalPoints = cart.reduce((sum, item) => sum + item.points * item.qty, 0);
  const exceedsPoints = totalPoints > availablePoints;

  const handleCheckout = async () => {
    setMessage(null);

    if (cart.length === 0) return;

    // Automatic rejection if required points exceed possessed/available points
    if (exceedsPoints) {
      setMessage({
        type: "error",
        text: `Order rejected: You need ${totalPoints} Silver Miles, but only have ${availablePoints} available.`,
      });
      return;
    }

    setSubmitting(true);
    try {
      const orderNumber = `PYM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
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
        text: `Order ${orderNumber} submitted! Track it in "My Orders".`,
      });
    } catch (err) {
      setMessage({ type: "error", text: `Failed to submit order: ${err.message}` });
    }
    setSubmitting(false);
  };

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2>Your Cart</h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="drawer-body">
          {message && (
            <div className={`alert ${message.type}`}>
              {message.type === "error" ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
              <span>{message.text}</span>
            </div>
          )}

          {cart.length === 0 ? (
            <p className="empty-cart">Your cart is empty.</p>
          ) : (
            <div className="cart-list">
              {cart.map((item) => (
                <div key={item.id} className="cart-item">
                  <div>
                    <h4>{item.name}</h4>
                    <span className="muted">{item.points} Silver Miles each</span>
                  </div>
                  <div className="qty-controls">
                    <button onClick={() => onUpdateQty(item.id, item.qty - 1)}>-</button>
                    <span>{item.qty}</span>
                    <button
                      disabled={item.qty >= item.stock}
                      onClick={() => onUpdateQty(item.id, item.qty + 1)}
                    >
                      +
                    </button>
                    <button className="del-btn" onClick={() => onUpdateQty(item.id, 0)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="drawer-footer">
          <div className="summary-row">
            <span>Available Silver Miles:</span>
            <strong>{availablePoints}</strong>
          </div>
          <div className="summary-row">
            <span>Cart Total:</span>
            <strong className={exceedsPoints ? "text-red" : ""}>{totalPoints}</strong>
          </div>

          {exceedsPoints && (
            <p className="error-hint">
              Insufficient Silver Miles. Remove items to proceed.
            </p>
          )}

          <button
            className="checkout-btn"
            disabled={cart.length === 0 || exceedsPoints || submitting}
            onClick={handleCheckout}
          >
            {submitting ? "Submitting..." : "Submit Redemption Order"}
          </button>
        </div>
      </div>
    </div>
  );
}