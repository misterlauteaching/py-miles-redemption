import { useEffect, useState } from "react";
import { ref, onValue, update, push, set, remove } from "firebase/database";
import * as XLSX from "xlsx";
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType } from "docx";
import { saveAs } from "file-saver";
import { FileSpreadsheet, FileText, Plus, Check, X, PackageCheck, Upload, Image as ImageIcon, Pencil } from "lucide-react";
import { db } from "../firebase";
import ImageCropModal from "./ImageCropModal";

const GIFT_CATEGORIES = [
  "文具",
  "薯片",
  "飲品",
  "朱古力",
  "速食",
  "糖果",
  "餅乾",
  "日用品",
  "精品",
  "玩具",
  "其他"
];

export default function AdminPanel({ gifts }) {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [activeTab, setActiveTab] = useState("orders");

  // Single Gift Form State
  const [giftName, setGiftName] = useState("");
  const [giftCategory, setGiftCategory] = useState(GIFT_CATEGORIES[0]);
  const [giftPoints, setGiftPoints] = useState(10);
  const [giftStock, setGiftStock] = useState(20);
  const [giftImage, setGiftImage] = useState("");

  // Inline Edit State
  const [editingGiftId, setEditingGiftId] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", category: "", points: 0, stock: 0 });

  // Cropper Modal State
  const [cropImageSrc, setCropImageSrc] = useState(null);
  const [targetGiftId, setTargetGiftId] = useState(null);

  useEffect(() => {
    const ordersRef = ref(db, "orders");
    const unsubscribe = onValue(ordersRef, (snapshot) => {
      const data = snapshot.val() || {};
      const list = Object.entries(data)
        .map(([id, val]) => ({ id, ...val }))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setOrders(list);
    });
    return () => unsubscribe();
  }, []);

  const updateOrderStatus = async (orderId, newStatus) => {
    await update(ref(db, `orders/${orderId}`), { status: newStatus });
  };

  const exportToExcel = () => {
    const filtered = orders.filter((o) => o.status === statusFilter);
    if (filtered.length === 0) return alert("No orders to export in this tab.");

    const rows = filtered.map((o) => ({
      "Order Number": o.orderNumber,
      "Student ID": o.studentId,
      "Chinese Name": o.chName,
      "Items": o.items.map((i) => `${i.name} (x${i.qty})`).join(", "),
      "Total Silver Miles": o.totalPoints,
      "Status": o.status.toUpperCase(),
      "Date": new Date(o.createdAt).toLocaleString(),
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "PY Miles Orders");
    XLSX.writeFile(workbook, `PY_Miles_Orders_${statusFilter}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const exportReceiptDocx = async (order) => {
    const itemRows = order.items.map(
      (item) =>
        new TableRow({
          children: [
            new TableCell({ children: [new Paragraph(item.name)] }),
            new TableCell({ children: [new Paragraph(String(item.qty))] }),
            new TableCell({ children: [new Paragraph(String(item.points * item.qty))] }),
          ],
        })
    );

    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({ children: [new TextRun({ text: "Pui Ying Secondary School", bold: true, size: 32 })] }),
            new Paragraph({
              children: [new TextRun({ text: "PY Miles Gift Redemption - Confirmation of Receipt", bold: true, size: 24 })],
              spacing: { after: 300 },
            }),
            new Paragraph(`Order Number: ${order.orderNumber}`),
            new Paragraph(`Student ID: ${order.studentId}`),
            new Paragraph(`Student Name: ${order.chName}`),
            new Paragraph(`Order Date: ${new Date(order.createdAt).toLocaleDateString()}`),
            new Paragraph({ text: "", spacing: { after: 200 } }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Gift Item", bold: true })] })] }),
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Qty", bold: true })] })] }),
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Silver Miles", bold: true })] })] }),
                  ],
                }),
                ...itemRows,
              ],
            }),
            new Paragraph({
              children: [new TextRun({ text: `Total Silver Miles to Deduct: ${order.totalPoints}`, bold: true })],
              spacing: { before: 300, after: 400 },
            }),
            new Paragraph("I confirm that I have received the above item(s) in good condition."),
            new Paragraph({ text: "", spacing: { after: 400 } }),
            new Paragraph("Student Signature: ________________________      Date: ________________"),
            new Paragraph({ text: "", spacing: { after: 200 } }),
            new Paragraph("Teacher-in-Charge: ________________________      (Points Deducted: [  ])"),
          ],
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, `Receipt_${order.orderNumber}_${order.studentId}.docx`);
  };

  const downloadGiftTemplate = () => {
    const sample = [
      { Name: "Pilot G2 Pen", Category: "文具", Points: 10, Stock: 30, ImageUrl: "" },
      { Name: "School Folder", Category: "文具", Points: 15, Stock: 50, ImageUrl: "" },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Gifts");
    XLSX.writeFile(wb, "PY_Miles_Gift_Template.xlsx");
  };

  const handleBulkImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data, { type: "array" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);

    let count = 0;
    for (const row of rows) {
      const name = row.Name || row.name;
      if (!name) continue;
      const newGiftRef = push(ref(db, "gifts"));
      await set(newGiftRef, {
        name: String(name).trim(),
        category: String(row.Category || row.category || "其他").trim(),
        points: Number(row.Points || row.points || 10),
        stock: Number(row.Stock || row.stock || 0),
        imageUrl: String(row.ImageUrl || row.imageUrl || "").trim(),
      });
      count++;
    }
    alert(`Successfully imported ${count} gifts!`);
    e.target.value = "";
  };

  const handlePickPhoto = (e, giftId = null) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setTargetGiftId(giftId);
      setCropImageSrc(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handlePhotoUploaded = async (url) => {
    if (targetGiftId) {
      await update(ref(db, `gifts/${targetGiftId}`), { imageUrl: url });
    } else {
      setGiftImage(url);
    }
    setCropImageSrc(null);
    setTargetGiftId(null);
  };

  const handleAddGift = async (e) => {
    e.preventDefault();
    if (!giftName.trim()) return;
    const newGiftRef = push(ref(db, "gifts"));
    await set(newGiftRef, {
      name: giftName.trim(),
      category: giftCategory,
      points: Number(giftPoints),
      stock: Number(giftStock),
      imageUrl: giftImage.trim(),
    });
    setGiftName("");
    setGiftImage("");
  };

  const startEditing = (gift) => {
    setEditingGiftId(gift.id);
    setEditForm({
      name: gift.name,
      category: gift.category || GIFT_CATEGORIES[0],
      points: gift.points,
      stock: gift.stock,
    });
  };

  const handleSaveEdit = async (id) => {
    if (!editForm.name.trim()) return;
    await update(ref(db, `gifts/${id}`), {
      name: editForm.name.trim(),
      category: editForm.category,
      points: Number(editForm.points),
      stock: Number(editForm.stock),
    });
    setEditingGiftId(null);
  };

  const handleDeleteGift = async (id) => {
    if (confirm("Delete this gift?")) {
      await remove(ref(db, `gifts/${id}`));
    }
  };

  const filteredOrders = orders.filter((o) => o.status === statusFilter);

  return (
    <div className="admin-panel">
      <div className="tabs">
        <button
          className={`tab-btn ${activeTab === "orders" ? "active" : ""}`}
          onClick={() => setActiveTab("orders")}
        >
          Manage Orders
        </button>
        <button
          className={`tab-btn ${activeTab === "gifts" ? "active" : ""}`}
          onClick={() => setActiveTab("gifts")}
        >
          Manage Gifts ({gifts.length})
        </button>
      </div>

      {activeTab === "orders" ? (
        <div>
          <div className="admin-toolbar">
            <div className="category-pills">
              {["pending", "approved", "completed", "rejected"].map((st) => (
                <button
                  key={st}
                  className={`pill ${statusFilter === st ? "active" : ""}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st.toUpperCase()} ({orders.filter((o) => o.status === st).length})
                </button>
              ))}
            </div>
            <button className="export-btn" onClick={exportToExcel}>
              <FileSpreadsheet size={16} /> Export to Excel
            </button>
          </div>

          <div className="order-list">
            {filteredOrders.length === 0 ? (
              <p className="empty-state">No {statusFilter} orders.</p>
            ) : (
              filteredOrders.map((order) => (
                <div key={order.id} className="order-card">
                  <div className="order-header">
                    <div>
                      <strong>{order.orderNumber}</strong> — {order.chName} ({order.studentId})
                    </div>
                    <strong>{order.totalPoints} Silver Miles</strong>
                  </div>
                  <ul className="order-items">
                    {order.items?.map((i, idx) => (
                      <li key={idx}>{i.name} × {i.qty}</li>
                    ))}
                  </ul>
                  <div className="admin-actions">
                    {order.status === "pending" && (
                      <>
                        <button className="btn-approve" onClick={() => updateOrderStatus(order.id, "approved")}>
                          <Check size={15} /> Approve
                        </button>
                        <button className="btn-reject" onClick={() => updateOrderStatus(order.id, "rejected")}>
                          <X size={15} /> Reject
                        </button>
                      </>
                    )}
                    {order.status === "approved" && (
                      <button className="btn-complete" onClick={() => updateOrderStatus(order.id, "completed")}>
                        <PackageCheck size={15} /> Mark Completed
                      </button>
                    )}
                    <button className="btn-docx" onClick={() => exportReceiptDocx(order)}>
                      <FileText size={15} /> Download .docx Receipt
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="gifts-admin">
          {/* Bulk Import Bar */}
          <div className="add-gift-form">
            <div className="admin-toolbar" style={{ marginBottom: 0 }}>
              <div>
                <h3>Bulk Import Gifts</h3>
                <p className="muted">Upload an Excel (.xlsx) or CSV file with columns: Name, Category, Points, Stock</p>
              </div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button type="button" className="pill" onClick={downloadGiftTemplate}>
                  Download Template
                </button>
                <label className="export-btn" style={{ cursor: "pointer" }}>
                  <Upload size={16} /> Bulk Import Excel/CSV
                  <input type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleBulkImport} />
                </label>
              </div>
            </div>
          </div>

          {/* Single Gift Form */}
          <form className="add-gift-form" onSubmit={handleAddGift}>
            <h3>Add Single Gift</h3>
            <div className="form-grid">
              <div className="form-field">
                <label>Gift Name</label>
                <input
                  type="text"
                  placeholder="e.g. Pilot Pen"
                  value={giftName}
                  onChange={(e) => setGiftName(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label>Category</label>
                <select
                  value={giftCategory}
                  onChange={(e) => setGiftCategory(e.target.value)}
                >
                  {GIFT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>Silver Miles</label>
                <input
                  type="number"
                  placeholder="10"
                  value={giftPoints}
                  onChange={(e) => setGiftPoints(e.target.value)}
                  min="1"
                  required
                />
              </div>

              <div className="form-field">
                <label>Stock</label>
                <input
                  type="number"
                  placeholder="20"
                  value={giftStock}
                  onChange={(e) => setGiftStock(e.target.value)}
                  min="0"
                  required
                />
              </div>

              <div className="form-field">
                <label>Gift Photo</label>
                <label className="pill" style={{ display: "flex", alignItems: "center", gap: "6px", justifyContent: "center", cursor: "pointer" }}>
                  <ImageIcon size={16} />
                  {giftImage ? "Photo Ready ✓" : "Upload & Crop Photo"}
                  <input type="file" accept="image/*" hidden onChange={(e) => handlePickPhoto(e, null)} />
                </label>
              </div>

              <div className="form-field" style={{ justifyContent: "flex-end" }}>
                <button type="submit" className="add-btn" style={{ justifyContent: "center", height: "36px" }}>
                  <Plus size={16} /> Add Gift
                </button>
              </div>
            </div>
          </form>

          {/* Existing Gifts List */}
          <div className="gift-table">
            {gifts.map((g) => (
              <div key={g.id} className="gift-row">
                {editingGiftId === g.id ? (
                  <div className="edit-gift-inline">
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      placeholder="Gift Name"
                    />
                    <select
                      value={editForm.category}
                      onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    >
                      {GIFT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={editForm.points}
                      onChange={(e) => setEditForm({ ...editForm, points: e.target.value })}
                      min="1"
                      style={{ width: "80px" }}
                    />
                    <input
                      type="number"
                      value={editForm.stock}
                      onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                      min="0"
                      style={{ width: "80px" }}
                    />
                    <button className="btn-approve" onClick={() => handleSaveEdit(g.id)}>
                      <Check size={14} /> Save
                    </button>
                    <button className="pill" onClick={() => setEditingGiftId(null)}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      {g.imageUrl ? (
                        <img src={g.imageUrl} alt={g.name} style={{ width: 40, height: 40, borderRadius: 6, objectFit: "cover" }} />
                      ) : (
                        <div style={{ width: 40, height: 40, borderRadius: 6, background: "#e2e8f0" }} />
                      )}
                      <span>
                        <strong>{g.name}</strong> ({g.category}) — {g.points} Miles | Stock: {g.stock}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                      <button className="pill" onClick={() => startEditing(g)} style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "12px" }}>
                        <Pencil size={13} /> Edit
                      </button>
                      <label className="pill" style={{ cursor: "pointer", fontSize: "12px" }}>
                        Upload Photo
                        <input type="file" accept="image/*" hidden onChange={(e) => handlePickPhoto(e, g.id)} />
                      </label>
                      <button className="del-btn" onClick={() => handleDeleteGift(g.id)}>
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {cropImageSrc && (
        <ImageCropModal
          imageSrc={cropImageSrc}
          onClose={() => setCropImageSrc(null)}
          onUploaded={handlePhotoUploaded}
        />
      )}
    </div>
  );
}