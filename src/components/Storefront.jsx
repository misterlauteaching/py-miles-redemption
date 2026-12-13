import { useEffect, useState } from "react";
import { Search, ShoppingBag, Package, X, Sparkles, Minus, Plus } from "lucide-react";
import RevealOnScroll from "./RevealOnScroll";
import { GIFT_CATEGORIES } from "../giftCategories";

export default function Storefront({
  gifts,
  cart,
  onAddToCart,
  studentInfo,
  availablePoints = 0,
  pendingPoints = 0,
  t,
}) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [modalGift, setModalGift] = useState(null);
  const [pickQty, setPickQty] = useState(1);

  // Filter tabs follow the same category order as the grouped catalogue,
  // showing only categories that actually have gifts.
  const presentCategories = new Set(gifts.map((g) => g.category).filter(Boolean));
  const categories = [
    "All",
    ...GIFT_CATEGORIES.filter((cat) => presentCategories.has(cat)),
    ...[...presentCategories].filter((cat) => !GIFT_CATEGORIES.includes(cat)),
  ];

  const filteredGifts = gifts.filter((gift) => {
    const matchesSearch = gift.name
      .toLowerCase()
      .includes(search.toLowerCase().trim());
    const matchesCategory =
      selectedCategory === "All" || gift.category === selectedCategory;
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

  useEffect(() => {
    if (!modalGift) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setModalGift(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalGift]);

  const maxAddable = modalGift
    ? Math.max(1, modalGift.stock - getCartQty(modalGift.id))
    : 1;

  const hasActiveFilter = search.trim() !== "" || selectedCategory !== "All";

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Editorial Hero & Balance Summary */}
      <RevealOnScroll>
        <section className="glass-card rounded-3xl p-5 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] font-semibold text-gold">
              <Sparkles size={13} />
              <span>{t?.schoolName || "Pui Ying Secondary School"}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                {t?.storeHeroTitle || "精選獎賞目錄"}
              </h1>
              <span className="text-xs font-medium text-ink-muted tabular-nums">
                {filteredGifts.length} {t?.showingItems || "件禮品"}
              </span>
            </div>
            <p className="text-sm text-ink-muted max-w-xl leading-relaxed">
              {t?.storeHeroSubtitle ||
                "使用你的可用 PY Miles 換領心儀禮品，提交後請等待老師批核領取。"}
            </p>
          </div>

          {/* Student Balance Glass Highlight */}
          <div className="rounded-2xl bg-gradient-to-br from-ink to-ink-hover text-white px-5 py-4 min-w-[215px] shadow-[0_12px_28px_rgba(20,34,56,0.18)] border border-white/10 flex items-center justify-between md:flex-col md:items-end md:justify-center gap-1">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-gold-soft/85 font-medium md:text-right">
                {t?.availableBalance || "可用餘額"}
              </p>
              {studentInfo && (
                <p className="text-xs text-white/70 mt-0.5 md:hidden">
                  {studentInfo.chName || studentInfo.studentId}
                </p>
              )}
            </div>
            <div className="text-right">
              <div className="flex items-baseline justify-end gap-1.5">
                <span className="text-2xl sm:text-3xl font-bold tabular-nums tracking-tight text-gold-soft">
                  {availablePoints}
                </span>
                <span className="text-xs font-medium text-white/80">
                  {t?.silverMiles || "PY Miles"}
                </span>
              </div>
              {pendingPoints > 0 && (
                <p className="text-[11px] text-white/65 tabular-nums mt-0.5">
                  {t?.pendingDeduction || "待批核預留"}: {pendingPoints}
                </p>
              )}
            </div>
          </div>
        </section>
      </RevealOnScroll>

      {/* Search & Responsive Category Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3.5">
        {/* Search Input */}
        <div className="glass-input flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 w-full md:w-72 lg:w-80">
          <Search size={17} className="text-ink-muted shrink-0" />
          <input
            type="text"
            placeholder={t?.searchPlaceholder || "搜尋禮品..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted/75 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="p-0.5 rounded-full text-ink-muted hover:text-ink hover:bg-ivory-deep/60 transition-colors"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Category Pills — Horizontal Scroll on Mobile, Wrapped on Desktop */}
        <div
          role="tablist"
          aria-label="Categories"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-4 px-4 pb-1 md:mx-0 md:px-0 md:pb-0 md:flex-wrap"
        >
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedCategory(cat)}
                className={`snap-start shrink-0 rounded-full px-3.5 py-1.5 text-xs sm:text-[13px] font-medium transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                  isSelected
                    ? "bg-ink text-white shadow-[0_4px_12px_rgba(20,34,56,0.2)] border border-ink"
                    : "glass-pill text-ink-soft hover:bg-white hover:text-ink hover:border-gold/50"
                }`}
              >
                {cat === "All" ? t?.allCategories || "全部" : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Gift Grid — 2-Col Mobile -> 3-Col Tablet -> 4-Col Desktop */}
      {filteredGifts.length === 0 ? (
        <div className="glass-card rounded-3xl py-16 px-6 text-center flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-ivory-deep/70 flex items-center justify-center text-ink-muted">
            <Package size={28} strokeWidth={1.6} />
          </div>
          <p className="text-sm sm:text-base font-medium text-ink-soft">
            {t?.emptyGifts || "找不到相關禮品。"}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedCategory("All");
              }}
              className="mt-1 rounded-full bg-ink text-white px-4 py-2 text-xs font-semibold hover:bg-ink-hover active:scale-95 transition-all"
            >
              {t?.resetFilters || "重設篩選"}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {filteredGifts.map((gift, idx) => {
            const inCart = getCartQty(gift.id);
            const isSoldOut = gift.stock <= 0;
            const outOfStock = isSoldOut || inCart >= gift.stock;

            return (
              <RevealOnScroll
                key={gift.id}
                delay={(idx % 8) * 45}
                className="h-full"
              >
                <article
                  className={`group rounded-2xl overflow-hidden flex flex-col h-full ${
                    isSoldOut
                      ? "glass-card opacity-80"
                      : "glass-card-interactive"
                  }`}
                >
                  {/* 1:1 Image Stage */}
                  <div className="relative aspect-square bg-ivory-deep/55 overflow-hidden flex items-center justify-center">
                    {gift.imageUrl ? (
                      <img
                        src={gift.imageUrl}
                        alt={gift.name}
                        loading="lazy"
                        className={`w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isSoldOut
                            ? "grayscale opacity-60"
                            : "group-hover:scale-105"
                        }`}
                      />
                    ) : (
                      <div className="text-ink-muted/45 flex flex-col items-center gap-1.5">
                        <Package size={34} strokeWidth={1.5} />
                      </div>
                    )}

                    {/* Subtle gradient vignette for badge legibility */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/15 to-transparent"
                    />

                    {/* In-Cart Indicator Badge */}
                    {inCart > 0 && (
                      <span className="absolute top-2.5 left-2.5 rounded-full bg-gold/95 backdrop-blur-md text-white text-[10px] sm:text-[11px] font-semibold px-2.5 py-0.5 shadow-sm border border-white/25 tabular-nums">
                        {t?.inCart || "已選"} ×{inCart}
                      </span>
                    )}

                    {/* Frosted Stock Badge */}
                    <span
                      className={`absolute top-2.5 right-2.5 rounded-full backdrop-blur-md text-[10px] sm:text-[11px] font-medium px-2.5 py-0.5 border tabular-nums ${
                        isSoldOut
                          ? "bg-red-900/75 text-red-50 border-red-200/25"
                          : "bg-ink/70 text-white border-white/20"
                      }`}
                    >
                      {gift.stock > 0
                        ? `${t?.stock || "庫存"} ${gift.stock}`
                        : t?.outOfStock || "已換罄"}
                    </span>
                  </div>

                  {/* Card Details */}
                  <div className="p-3 sm:p-4 flex flex-col flex-1">
                    <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.12em] font-semibold text-gold">
                      {gift.category || "其他"}
                    </span>

                    <h3 className="mt-1 mb-3 font-serif text-sm sm:text-[15px] font-semibold leading-snug text-ink line-clamp-2 min-h-[2.45rem] sm:min-h-[2.7rem]">
                      {gift.name}
                    </h3>

                    {/* Card Footer */}
                    <div className="mt-auto pt-2.5 border-t border-border-warm/65 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div className="flex items-baseline gap-1">
                        <span className="text-base sm:text-lg font-bold tabular-nums text-ink leading-none">
                          {gift.points}
                        </span>
                        <span className="text-[11px] font-medium text-ink-muted">
                          {t?.silverMiles || "PY Miles"}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => openQtyModal(gift)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-gold active:scale-[0.97] disabled:bg-ink-muted/35 disabled:text-white/80 disabled:cursor-not-allowed transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1"
                      >
                        <ShoppingBag size={14} />
                        <span className="truncate">
                          {isSoldOut
                            ? t?.soldOut || "已售罄"
                            : inCart > 0
                            ? `${t?.addToCart || "加入"} (${inCart})`
                            : t?.addToCart || "加入購物車"}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              </RevealOnScroll>
            );
          })}
        </div>
      )}

      {/* Frosted Glass Quantity Selection Modal */}
      {modalGift && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="qty-modal-title"
          className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
          onClick={() => setModalGift(null)}
        >
          <div
            className="glass-surface w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl overflow-hidden animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-border-warm/70 flex items-center justify-between">
              <h3
                id="qty-modal-title"
                className="font-serif text-lg font-bold text-ink"
              >
                {t?.selectQty || "選擇數量"}
              </h3>
              <button
                type="button"
                onClick={() => setModalGift(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-ivory-deep/70 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 text-center">
              {/* Item Preview */}
              <div className="flex items-center gap-3.5 text-left rounded-2xl bg-ivory/80 border border-border-warm/75 p-3 mb-5">
                {modalGift.imageUrl ? (
                  <img
                    src={modalGift.imageUrl}
                    alt={modalGift.name}
                    className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/80"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-ivory-deep flex items-center justify-center text-ink-muted shrink-0">
                    <Package size={22} />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-serif font-semibold text-sm sm:text-base text-ink line-clamp-2">
                    {modalGift.name}
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                    {modalGift.points} {t?.silverMiles || "PY Miles"} /{" "}
                    {t?.perItem || "件"} · {t?.maxAddableLabel || "可加數量上限"}:{" "}
                    {maxAddable}
                  </p>
                </div>
              </div>

              {/* Quantity Stepper */}
              <div className="flex items-center justify-center gap-6 my-5">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setPickQty((q) => Math.max(1, q - 1))}
                  disabled={pickQty <= 1}
                  className="w-11 h-11 rounded-xl glass-pill flex items-center justify-center text-ink hover:bg-white hover:border-gold/60 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <Minus size={18} />
                </button>
                <span className="text-3xl font-bold tabular-nums text-ink min-w-[44px]">
                  {pickQty}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setPickQty((q) => Math.min(maxAddable, q + 1))}
                  disabled={pickQty >= maxAddable}
                  className="w-11 h-11 rounded-xl glass-pill flex items-center justify-center text-ink hover:bg-white hover:border-gold/60 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <Plus size={18} />
                </button>
              </div>

              <div className="mb-5 flex items-center justify-between rounded-xl bg-gold-soft/55 border border-gold/25 px-4 py-2.5 text-sm">
                <span className="text-ink-soft font-medium">
                  {t?.subtotal || "小計"}
                </span>
                <strong className="font-bold text-ink tabular-nums">
                  {modalGift.points * pickQty} {t?.silverMiles || "PY Miles"}
                </strong>
              </div>

              <button
                type="button"
                onClick={handleConfirmAdd}
                className="w-full rounded-xl bg-ink py-3.5 px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(20,34,56,0.2)] hover:bg-gold active:scale-[0.98] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
              >
                {t?.confirmAdd || "確認加入購物車"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}