import { useEffect, useState } from "react";
import { ref, onValue, update, push, set, remove } from "firebase/database";
import * as XLSX from "xlsx";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
} from "docx";
import { saveAs } from "file-saver";
import {
  FileSpreadsheet,
  FileText,
  Plus,
  Check,
  X,
  PackageCheck,
  Upload,
  Image as ImageIcon,
  Pencil,
  Trash2,
  Package,
  MessageSquareText,
  Send,
} from "lucide-react";
import { db } from "../firebase";
import ImageCropModal from "./ImageCropModal";
import RevealOnScroll from "./RevealOnScroll";
import { GIFT_CATEGORIES, GIFT_SORT_OPTIONS, sortGiftsBy } from "../giftCategories";

export default function AdminPanel({ gifts, t }) {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [activeTab, setActiveTab] = useState("orders");
  const [giftSort, setGiftSort] = useState("type-miles");
  const [pickupNotes, setPickupNotes] = useState({});
  const [savingOrderId, setSavingOrderId] = useState(null);
  const [savedNoteOrderId, setSavedNoteOrderId] = useState(null);

  // Single Gift Form State
  const [giftName, setGiftName] = useState("");
  const [giftCategory, setGiftCategory] = useState(GIFT_CATEGORIES[0]);
  const [giftPoints, setGiftPoints] = useState(10);
  const [giftStock, setGiftStock] = useState(20);
  const [giftImage, setGiftImage] = useState("");

  // Inline Edit State
  const [editingGiftId, setEditingGiftId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    category: "",
    points: 0,
    stock: 0,
  });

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

  const updateOrderStatus = async (order, newStatus) => {
    const note = (pickupNotes[order.id] ?? order.pickupMessage ?? "").trim();
    const payload = { status: newStatus };
    if (note || order.pickupMessage) {
      payload.pickupMessage = note;
    }
    if (newStatus === "approved") {
      payload.handledAt = new Date().toISOString();
    }
    await update(ref(db, `orders/${order.id}`), payload);
  };

  const handleSavePickupNote = async (order) => {
    const note = (pickupNotes[order.id] ?? order.pickupMessage ?? "").trim();
    setSavingOrderId(order.id);
    await update(ref(db, `orders/${order.id}`), {
      pickupMessage: note,
      handledAt: new Date().toISOString(),
    });
    setSavingOrderId(null);
    setSavedNoteOrderId(order.id);
    setTimeout(() => {
      setSavedNoteOrderId((cur) => (cur === order.id ? null : cur));
    }, 2000);
  };

  const exportToExcel = () => {
    const filtered = orders.filter((o) => o.status === statusFilter);
    if (filtered.length === 0) return alert("No orders to export in this tab.");

    const rows = filtered.map((o) => ({
      "Order Number": o.orderNumber,
      "Student ID": o.studentId,
      "Chinese Name": o.chName,
      Items: o.items.map((i) => `${i.name} (x${i.qty})`).join(", "),
      "Total Silver Miles": o.totalPoints,
      "Pick-up Details": o.pickupMessage || "",
      Status: o.status.toUpperCase(),
      Date: new Date(o.createdAt).toLocaleString(),
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "PY Miles Orders");
    XLSX.writeFile(
      workbook,
      `PY_Miles_Orders_${statusFilter}_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  const exportReceiptDocx = async (order) => {
    const itemRows = order.items.map(
      (item) =>
        new TableRow({
          children: [
            new TableCell({ children: [new Paragraph(item.name)] }),
            new TableCell({ children: [new Paragraph(String(item.qty))] }),
            new TableCell({
              children: [new Paragraph(String(item.points * item.qty))],
            }),
          ],
        })
    );

    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: "Pui Ying Secondary School",
                  bold: true,
                  size: 32,
                }),
              ],
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: "PY Miles Gift Redemption - Confirmation of Receipt",
                  bold: true,
                  size: 24,
                }),
              ],
              spacing: { after: 300 },
            }),
            new Paragraph(`Order Number: ${order.orderNumber}`),
            new Paragraph(`Student ID: ${order.studentId}`),
            new Paragraph(`Student Name: ${order.chName}`),
            new Paragraph(
              `Order Date: ${new Date(order.createdAt).toLocaleDateString()}`
            ),
            new Paragraph({ text: "", spacing: { after: 200 } }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                new TableRow({
                  children: [
                    new TableCell({
                      children: [
                        new Paragraph({
                          children: [new TextRun({ text: "Gift Item", bold: true })],
                        }),
                      ],
                    }),
                    new TableCell({
                      children: [
                        new Paragraph({
                          children: [new TextRun({ text: "Qty", bold: true })],
                        }),
                      ],
                    }),
                    new TableCell({
                      children: [
                        new Paragraph({
                          children: [
                            new TextRun({ text: "Silver Miles", bold: true }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                ...itemRows,
              ],
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: `Total Silver Miles to Deduct: ${order.totalPoints}`,
                  bold: true,
                }),
              ],
              spacing: { before: 300, after: 400 },
            }),
            new Paragraph(
              "I confirm that I have received the above item(s) in good condition."
            ),
            new Paragraph({ text: "", spacing: { after: 400 } }),
            new Paragraph(
              "Student Signature: ________________________      Date: ________________"
            ),
            new Paragraph({ text: "", spacing: { after: 200 } }),
            new Paragraph(
              "Teacher-in-Charge: ________________________      (Points Deducted: [  ])"
            ),
          ],
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, `Receipt_${order.orderNumber}_${order.studentId}.docx`);
  };

  const downloadGiftTemplate = () => {
    const sample = [
      {
        Name: "Pilot G2 Pen",
        Category: "文具",
        Points: 10,
        Stock: 30,
        ImageUrl: "",
      },
      {
        Name: "School Folder",
        Category: "文具",
        Points: 15,
        Stock: 50,
        ImageUrl: "",
      },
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

  const sortedGifts = sortGiftsBy(gifts, giftSort);

  return (
    <div className="space-y-6">
      {/* Header & Top Switcher */}
      <RevealOnScroll>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            {t?.adminPanel || "Admin Panel"}
          </h1>

          <div className="inline-flex items-center gap-1.5 p-1 rounded-2xl glass-pill self-start">
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 active:scale-[0.97] ${
                activeTab === "orders"
                  ? "bg-ink text-white shadow-sm"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              Manage Orders
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("gifts")}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 active:scale-[0.97] tabular-nums ${
                activeTab === "gifts"
                  ? "bg-ink text-white shadow-sm"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              Manage Gifts ({gifts.length})
            </button>
          </div>
        </div>
      </RevealOnScroll>

      {activeTab === "orders" ? (
        <div className="space-y-5">
          {/* Toolbar */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0 md:flex-wrap">
              {[
                { key: "pending", label: "PENDING" },
                { key: "approved", label: "HANDLED / TO COLLECT" },
                { key: "completed", label: "COMPLETED" },
                { key: "rejected", label: "REJECTED" },
              ].map(({ key, label }) => {
                const isSelected = statusFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStatusFilter(key)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-all duration-200 active:scale-95 tabular-nums ${
                      isSelected
                        ? "bg-ink text-white shadow-sm"
                        : "glass-pill text-ink-soft hover:bg-white hover:text-ink"
                    }`}
                  >
                    {label} ({orders.filter((o) => o.status === key).length})
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={exportToExcel}
              className="self-start md:self-auto inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 active:scale-[0.97] transition-all"
            >
              <FileSpreadsheet size={16} />
              <span>Export to Excel</span>
            </button>
          </div>

          {/* Orders List */}
          {filteredOrders.length === 0 ? (
            <div className="glass-card rounded-3xl py-16 px-6 text-center text-sm text-ink-muted">
              No {statusFilter} orders.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredOrders.map((order, idx) => {
                const draftNote =
                  pickupNotes[order.id] ?? order.pickupMessage ?? "";
                const canEditNote =
                  order.status === "pending" || order.status === "approved";

                return (
                  <RevealOnScroll key={order.id} delay={(idx % 6) * 45}>
                    <article className="glass-card rounded-2xl p-5 flex flex-col h-full gap-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-border-warm/70">
                        <div className="text-sm text-ink">
                          <strong className="font-serif text-base font-bold">
                            {order.orderNumber}
                          </strong>{" "}
                          <span className="text-ink-muted">—</span>{" "}
                          <span className="font-medium">{order.chName}</span>{" "}
                          <span className="text-xs text-ink-muted">
                            ({order.studentId})
                          </span>
                        </div>
                        <strong className="text-sm font-bold text-gold tabular-nums">
                          {order.totalPoints} Silver Miles
                        </strong>
                      </div>

                      <ul className="space-y-1.5 text-sm text-ink-soft flex-1 list-disc list-inside">
                        {order.items?.map((i, itemIdx) => (
                          <li key={itemIdx}>
                            {i.name} × {i.qty}
                          </li>
                        ))}
                      </ul>

                      {/* Teacher Pick-up Details Message Box */}
                      {canEditNote ? (
                        <div className="space-y-1.5 pt-1">
                          <label
                            htmlFor={`pickup-note-${order.id}`}
                            className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft"
                          >
                            <MessageSquareText
                              size={14}
                              className="text-gold shrink-0"
                            />
                            <span>
                              Pick-up Details / Message to Student (領取詳情)
                            </span>
                          </label>
                          <textarea
                            id={`pickup-note-${order.id}`}
                            rows={2}
                            value={draftNote}
                            onChange={(e) =>
                              setPickupNotes((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            placeholder="e.g. Please collect at Staff Room 2 during recess / after school (bring student ID)"
                            className="glass-input w-full rounded-xl px-3 py-2 text-xs sm:text-sm text-ink placeholder:text-ink-muted/70 resize-y"
                          />
                        </div>
                      ) : (
                        order.pickupMessage && (
                          <div className="rounded-xl bg-ivory/80 border border-border-warm/80 px-3.5 py-2.5 text-xs text-ink-soft space-y-0.5">
                            <p className="font-semibold text-ink">
                              Pick-up Details:
                            </p>
                            <p className="whitespace-pre-line">
                              {order.pickupMessage}
                            </p>
                          </div>
                        )
                      )}

                      <div className="pt-3 border-t border-border-warm/70 flex flex-wrap gap-2">
                        {order.status === "pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                updateOrderStatus(order, "approved")
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-xs font-semibold text-white hover:bg-gold active:scale-95 transition-all"
                            >
                              <Send size={13} /> Approve &amp; Send to Student
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateOrderStatus(order, "rejected")
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 active:scale-95 transition-all"
                            >
                              <X size={14} /> Reject
                            </button>
                          </>
                        )}
                        {order.status === "approved" && (
                          <>
                            <button
                              type="button"
                              disabled={savingOrderId === order.id}
                              onClick={() => handleSavePickupNote(order)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-xs font-semibold text-white hover:bg-gold active:scale-95 disabled:opacity-50 transition-all"
                            >
                              <Send size={13} />
                              {savedNoteOrderId === order.id
                                ? "Updated & Sent ✓"
                                : savingOrderId === order.id
                                ? "Saving..."
                                : "Update Pick-up Message"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateOrderStatus(order, "completed")
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 active:scale-95 transition-all"
                            >
                              <PackageCheck size={14} /> Mark Completed
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => exportReceiptDocx(order)}
                          className="inline-flex items-center gap-1.5 rounded-xl glass-pill px-3.5 py-2 text-xs font-semibold text-ink-soft hover:bg-white hover:text-ink active:scale-95 transition-all"
                        >
                          <FileText size={14} /> Download .docx Receipt
                        </button>
                      </div>
                    </article>
                  </RevealOnScroll>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Bulk Import Card */}
          <section className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-serif text-lg font-bold text-ink">
                Bulk Import Gifts
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
                Upload an Excel (.xlsx) or CSV file with columns: Name, Category,
                Points, Stock
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={downloadGiftTemplate}
                className="glass-pill rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold text-ink-soft hover:bg-white hover:text-ink active:scale-95 transition-all"
              >
                Download Template
              </button>
              <label className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 active:scale-95 transition-all cursor-pointer">
                <Upload size={15} />
                <span>Bulk Import Excel/CSV</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  hidden
                  onChange={handleBulkImport}
                />
              </label>
            </div>
          </section>

          {/* Add Single Gift Form */}
          <form
            className="glass-card rounded-2xl p-5 space-y-4"
            onSubmit={handleAddGift}
          >
            <h2 className="font-serif text-lg font-bold text-ink">
              Add Single Gift
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 items-end">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-ink-soft">
                  Gift Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Pilot Pen"
                  value={giftName}
                  onChange={(e) => setGiftName(e.target.value)}
                  required
                  className="glass-input rounded-xl px-3.5 py-2.5 text-sm text-ink"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-ink-soft">
                  Category
                </label>
                <select
                  value={giftCategory}
                  onChange={(e) => setGiftCategory(e.target.value)}
                  className="glass-input rounded-xl px-3.5 py-2.5 text-sm text-ink"
                >
                  {GIFT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-ink-soft">
                  Silver Miles
                </label>
                <input
                  type="number"
                  placeholder="10"
                  value={giftPoints}
                  onChange={(e) => setGiftPoints(e.target.value)}
                  min="1"
                  required
                  className="glass-input rounded-xl px-3.5 py-2.5 text-sm text-ink tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-ink-soft">
                  Stock
                </label>
                <input
                  type="number"
                  placeholder="20"
                  value={giftStock}
                  onChange={(e) => setGiftStock(e.target.value)}
                  min="0"
                  required
                  className="glass-input rounded-xl px-3.5 py-2.5 text-sm text-ink tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-ink-soft">
                  Gift Photo
                </label>
                <label className="glass-pill rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium text-ink-soft hover:bg-white hover:text-ink flex items-center justify-center gap-1.5 cursor-pointer transition-all">
                  <ImageIcon size={15} className="text-gold" />
                  <span className="truncate">
                    {giftImage ? "Photo Ready ✓" : "Upload & Crop"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => handlePickPhoto(e, null)}
                  />
                </label>
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-gold active:scale-[0.97] transition-all"
              >
                <Plus size={16} /> Add Gift
              </button>
            </div>
          </form>

          {/* Existing Gifts List */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h2 className="font-serif text-lg font-bold text-ink">
              Existing Gifts ({gifts.length})
            </h2>
            <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink-soft">
              Sort by
              <select
                value={giftSort}
                onChange={(e) => setGiftSort(e.target.value)}
                className="glass-input rounded-xl px-3.5 py-2.5 text-sm text-ink"
                aria-label="Sort gifts"
              >
                {GIFT_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="space-y-2.5">
            {sortedGifts.map((g) => (
              <div
                key={g.id}
                className="glass-card rounded-2xl p-3.5 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                {editingGiftId === g.id ? (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 w-full items-center">
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) =>
                        setEditForm({ ...editForm, name: e.target.value })
                      }
                      placeholder="Gift Name"
                      className="sm:col-span-4 glass-input rounded-xl px-3 py-2 text-sm text-ink"
                    />
                    <select
                      value={editForm.category}
                      onChange={(e) =>
                        setEditForm({ ...editForm, category: e.target.value })
                      }
                      className="sm:col-span-2 glass-input rounded-xl px-3 py-2 text-sm text-ink"
                    >
                      {GIFT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={editForm.points}
                      onChange={(e) =>
                        setEditForm({ ...editForm, points: e.target.value })
                      }
                      min="1"
                      className="sm:col-span-2 glass-input rounded-xl px-3 py-2 text-sm text-ink tabular-nums"
                    />
                    <input
                      type="number"
                      value={editForm.stock}
                      onChange={(e) =>
                        setEditForm({ ...editForm, stock: e.target.value })
                      }
                      min="0"
                      className="sm:col-span-2 glass-input rounded-xl px-3 py-2 text-sm text-ink tabular-nums"
                    />
                    <div className="sm:col-span-2 flex items-center gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(g.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-white hover:bg-gold active:scale-95 transition-all"
                      >
                        <Check size={14} /> Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingGiftId(null)}
                        className="glass-pill rounded-xl px-3 py-2 text-xs font-semibold text-ink-soft hover:bg-white transition-all"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3.5 min-w-0">
                      {g.imageUrl ? (
                        <img
                          src={g.imageUrl}
                          alt={g.name}
                          className="w-11 h-11 rounded-xl object-cover shrink-0 border border-white/80 shadow-xs"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-ivory-deep/80 flex items-center justify-center text-ink-muted shrink-0">
                          <Package size={18} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-serif font-semibold text-sm sm:text-base text-ink truncate">
                          {g.name}
                        </p>
                        <p className="text-xs text-ink-muted tabular-nums">
                          <span className="text-gold font-medium">
                            {g.category}
                          </span>{" "}
                          · {g.points} Miles · Stock: {g.stock}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditing(g)}
                        className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-white hover:text-ink active:scale-95 transition-all"
                      >
                        <Pencil size={13} /> Edit
                      </button>
                      <label className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-white hover:text-ink active:scale-95 transition-all cursor-pointer">
                        <ImageIcon size={13} /> Upload Photo
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => handlePickPhoto(e, g.id)}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => handleDeleteGift(g.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-red-50/90 border border-red-200/80 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 active:scale-95 transition-all"
                      >
                        <Trash2 size={13} /> Delete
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