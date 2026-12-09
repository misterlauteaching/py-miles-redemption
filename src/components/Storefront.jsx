import { useState } from "react";
import { Search, ShoppingBag, Package, X } from "lucide-react";

export default function Storefront({ gifts, cart, onAddToCart, t }) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [modalGift, setModalGift] = useState(null);
  const [pickQty, setPickQty] = useState(1);

  const categories = ["All", ...new Set(gifts.map((g) => g.category).filter(Boolean))];

  const filteredGifts = gifts.filter((gift) => {
    const matchesSearch = gift.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || gift.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getCartQty = (giftId) => {
    const item = cart.find((c) => c.id === giftId);
    return item ? item.qty : 0;
  };

  const openQtyModal = (gift) => {
    setModalGift(gift);
    setPickQty(1);
  };

  const handleConfirmAdd = () => {
    if (!modalGift) return;
    onAddToCart(modalGift, pickQty);
    setModalGift(null);
  };

  const maxAddable = modalGift ? Math.max(1, modalGift.stock - getCartQty(modalGift.id)) : 1;

  return (
    <div className="storefront">
      {/* Search & Category Filter Bar */}
      <div className="filter-bar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder={t?.searchPlaceholder || "搜尋禮品..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="category-pills">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`pill ${selectedCategory === cat ? "active" : ""}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat === "All" ? (t?.allCategories || "全部") : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Gift Grid */}
      {filteredGifts.length === 0 ? (
        <div className="empty-state">
          <Package size={48} />
          <p>找不到相關禮品。</p>
        </div>
      ) : (
        <div className="gift-grid">
          {filteredGifts.map((gift) => {
            const inCart = getCartQty(gift.id);
            const outOfStock = gift.stock <= 0 || inCart >= gift.stock;

            return (
              <div key={gift.id} className="gift-card">
                <div className="gift-img-wrap">
                  {gift.imageUrl ? (
                    <img src={gift.imageUrl} alt={gift.name} />
                  ) : (
                    <div className="img-placeholder">
                      <Package size={36} />
                    </div>
                  )}
                  <span className="stock-badge">
                    {gift.stock > 0 ? `${t?.stock || "庫存"}: ${gift.stock}` : (t?.outOfStock || "已換罄")}
                  </span>
                </div>
                <div className="gift-info">
                  <span className="gift-cat">{gift.category || "其他"}</span>
                  <h3>{gift.name}</h3>
                  <div className="gift-footer">
                    <span className="points-tag">{gift.points} PY Miles</span>
                    <button
                      className="add-btn"
                      disabled={outOfStock}
                      onClick={() => openQtyModal(gift)}
                    >
                      <ShoppingBag size={16} />
                      {gift.stock <= 0 ? (t?.soldOut || "已售罄") : inCart > 0 ? `加入購物車 (${inCart})` : "加入購物車"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quantity Selection Pop-up */}
      {modalGift && (
        <div className="modal-overlay" onClick={() => setModalGift(null)}>
          <div className="qty-modal" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3>選擇數量</h3>
              <button className="icon-btn" onClick={() => setModalGift(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="qty-modal-body">
              <p className="qty-gift-name"><strong>{modalGift.name}</strong></p>
              <p className="muted">{modalGift.points} PY Miles / 件（可加數量上限：{maxAddable}）</p>

              <div className="qty-picker">
                <button
                  type="button"
                  onClick={() => setPickQty((q) => Math.max(1, q - 1))}
                  disabled={pickQty <= 1}
                >
                  -
                </button>
                <span>{pickQty}</span>
                <button
                  type="button"
                  onClick={() => setPickQty((q) => Math.min(maxAddable, q + 1))}
                  disabled={pickQty >= maxAddable}
                >
                  +
                </button>
              </div>

              <p className="qty-subtotal">
                小計：<strong>{modalGift.points * pickQty} PY Miles</strong>
              </p>

              <button className="checkout-btn" onClick={handleConfirmAdd}>
                確認加入購物車
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}