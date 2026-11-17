// [aliases, unit, kcal, protein, carbs, fat]
export const FOODS: [string[], string, number, number, number, number][] = [
  [["black tea", "green tea"], "cup", 2, 0, 0.5, 0],
  [["tea", "chai"], "cup (milk & sugar)", 60, 1.5, 9, 2],
  [["coffee"], "cup (milk & sugar)", 80, 2, 11, 3],
  [["fried rice"], "cup", 240, 6, 38, 7],
  [["biryani", "biriyani"], "plate", 500, 22, 65, 16],
  [["khichuri", "khichdi"], "plate", 400, 12, 65, 10],
  [["rice", "bhat"], "cup cooked", 205, 4, 45, 0.4],
  [["paratha"], "piece", 260, 5, 32, 12],
  [["roti", "chapati"], "piece", 110, 3.5, 18, 3],
  [["samosa", "singara"], "piece", 260, 4, 24, 17],
  [["omelette", "omelet"], "1 egg", 100, 6.5, 0.6, 7.5],
  [["egg"], "egg", 78, 6, 0.6, 5],
  [["dal", "lentil"], "bowl", 120, 7, 18, 2],
  [["chicken"], "100 g", 190, 18, 4, 11],
  [["fish"], "100 g", 150, 16, 3, 8],
  [["beef", "mutton"], "100 g", 220, 20, 3, 14],
  [["vegetable", "sabji", "bhaji"], "100 g", 80, 2, 8, 5],
  [["potato", "aloo"], "medium", 140, 3, 32, 0.2],
  [["bread", "toast"], "slice", 75, 2.5, 14, 1],
  [["banana"], "medium", 105, 1.3, 27, 0.4],
  [["apple"], "medium", 95, 0.5, 25, 0.3],
  [["noodles", "maggi"], "pack", 350, 8, 50, 13],
];

export function estimate(input: string) {
  const q = input.toLowerCase().trim();
  const qty = parseFloat(q.match(/^(\d+(\.\d+)?)/)?.[1] ?? "1");
  const hit = FOODS.find(([names]) => names.some((n) => q.includes(n)));
  if (!hit) return null;
  const [names, unit, k, p, c, f] = hit;
  return { name: `${qty} × ${names[0]}`, unit, kcal: Math.round(k * qty), p: +(p * qty).toFixed(1), c: +(c * qty).toFixed(1), f: +(f * qty).toFixed(1) };
}
