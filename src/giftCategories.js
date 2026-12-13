// Single source of truth for gift category order across the catalogue,
// filter tabs and Admin Panel dropdowns.
// Order chosen by Andrew: food first (chocolate, sweets, instant food,
// biscuits, crisps), then drinks, then other goods, stationery last.
export const GIFT_CATEGORIES = [
  "朱古力",
  "糖果",
  "速食",
  "餅乾",
  "薯片",
  "飲品",
  "日用品",
  "精品",
  "玩具",
  "其他",
  "文具",
];

const CATEGORY_INDEX = new Map(GIFT_CATEGORIES.map((cat, i) => [cat, i]));

function categoryRank(category) {
  const idx = CATEGORY_INDEX.get(category);
  // Unknown or missing categories go after every known category.
  return idx === undefined ? GIFT_CATEGORIES.length : idx;
}

function pointsRank(points) {
  const n = Number(points);
  // Non-numeric or missing points go last within their category.
  return Number.isFinite(n) ? n : Number.POSITIVE_INFINITY;
}

// Display order: type of goods first (GIFT_CATEGORIES order), then PY miles
// needed ascending, then name. Display-only; gift data is not modified.
export function sortGifts(gifts) {
  return [...gifts].sort((a, b) => {
    const byCategory = categoryRank(a.category) - categoryRank(b.category);
    if (byCategory !== 0) return byCategory;
    const byPoints = pointsRank(a.points) - pointsRank(b.points);
    if (byPoints !== 0) return byPoints;
    return String(a.name || "").localeCompare(String(b.name || ""), "zh-Hant");
  });
}

// Sort options for the teacher/admin Manage Gifts list. Display-only.
export const GIFT_SORT_OPTIONS = [
  { value: "type-miles", label: "Type, then PY Miles (low → high)" },
  { value: "miles-asc", label: "PY Miles (low → high)" },
  { value: "miles-desc", label: "PY Miles (high → low)" },
  { value: "name", label: "Name (A–Z)" },
  { value: "stock-asc", label: "Stock (low → high)" },
];

function stockRank(stock) {
  const n = Number(stock);
  return Number.isFinite(n) ? n : Number.POSITIVE_INFINITY;
}

export function sortGiftsBy(gifts, mode) {
  if (!mode || mode === "type-miles") return sortGifts(gifts);
  const byName = (a, b) =>
    String(a.name || "").localeCompare(String(b.name || ""), "zh-Hant");
  return [...gifts].sort((a, b) => {
    let diff = 0;
    if (mode === "miles-asc") diff = pointsRank(a.points) - pointsRank(b.points);
    else if (mode === "miles-desc") {
      const pa = pointsRank(a.points);
      const pb = pointsRank(b.points);
      diff = (pb === Number.POSITIVE_INFINITY ? -1 : pa === Number.POSITIVE_INFINITY ? 1 : pb - pa);
    } else if (mode === "stock-asc") diff = stockRank(a.stock) - stockRank(b.stock);
    else if (mode === "name") diff = byName(a, b);
    return diff !== 0 ? diff : byName(a, b);
  });
}
