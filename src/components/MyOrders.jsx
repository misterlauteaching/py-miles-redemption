import { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { Clock, CheckCircle, PackageCheck } from "lucide-react";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function MyOrders() {
  const { studentInfo } = useAuth();
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState("pending");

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

  return (
    <div className="my-orders">
      <div className="tabs">
        <button
          className={`tab-btn ${tab === "pending" ? "active" : ""}`}
          onClick={() => setTab("pending")}
        >
          <Clock size={16} /> Pending ({orders.filter((o) => o.status === "pending").length})
        </button>
        <button
          className={`tab-btn ${tab === "approved" ? "active" : ""}`}
          onClick={() => setTab("approved")}
        >
          <CheckCircle size={16} /> Approved ({orders.filter((o) => o.status === "approved").length})
        </button>
        <button
          className={`tab-btn ${tab === "completed" ? "active" : ""}`}
          onClick={() => setTab("completed")}
        >
          <PackageCheck size={16} /> Completed ({orders.filter((o) => o.status === "completed").length})
        </button>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="empty-state">
          <p>No {tab} orders yet.</p>
        </div>
      ) : (
        <div className="order-list">
          {filteredOrders.map((order) => (
            <div key={order.id} className="order-card">
              <div className="order-header">
                <div>
                  <strong>{order.orderNumber}</strong>
                  <span className="muted">
                    {" "}• {new Date(order.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <span className={`status-badge ${order.status}`}>
                  {order.status.toUpperCase()}
                </span>
              </div>

              <ul className="order-items">
                {order.items?.map((item, idx) => (
                  <li key={idx}>
                    {item.name} × {item.qty} ({item.points * item.qty} Silver Miles)
                  </li>
                ))}
              </ul>

              <div className="order-footer">
                <strong>Total: {order.totalPoints} Silver Miles</strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}