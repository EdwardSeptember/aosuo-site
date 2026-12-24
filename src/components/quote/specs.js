// 产品规格选项：从 sizes 尺码/规格表推导出「可选的规格」
// 衬垫：cols = ["测量围度 (cm)","货号"] → "20-21 cm · USLSL20"
// 矫形：cols = ["规格"]（有的还有第二列）→ "（1000x1400x2)mm平板"

const COL_EN = {
  尺码: 'Size',
  '高(CM)': 'Height (cm)',
  '大腿围(CM)': 'Thigh circumference (cm)',
  '小腿围(CM)': 'Calf circumference (cm)',
  '下口内直径(CM)': 'Lower opening Ø (cm)',
  '上口内直径(CM)': 'Upper opening Ø (cm)',
  '上腿围(CM)': 'Upper circumference (cm)',
  '腿肚围长(CM)': 'Calf length (cm)',
  规格: 'Specification',
  '测量围度 (cm)': 'Measured size (cm)',
  货号: 'Part No.',
};

export function colLabel(col, lang) {
  return lang === 'en' ? COL_EN[col] || col : col;
}

export function specOptions(product) {
  const sizes = product && product.sizes;
  if (!sizes || !Array.isArray(sizes.rows) || !sizes.rows.length) return [];
  const seen = new Set();
  const out = [];
  for (const row of sizes.rows) {
    if (!Array.isArray(row)) continue;
    const parts = row.filter((v) => v !== null && v !== undefined && String(v).trim() !== '').map((v) => String(v).trim());
    if (!parts.length) continue;
    const main = parts[0];
    const sub = parts.slice(1).join(' · ');
    const value = sub ? `${main} · ${sub}` : main;
    if (seen.has(value)) continue;
    seen.add(value);
    out.push({ value, main, sub });
  }
  return out;
}

// 规格列的表头文案，用于详情页下拉框上方的说明
export function specColHint(product, lang) {
  const cols = product && product.sizes && product.sizes.cols;
  if (!Array.isArray(cols) || !cols.length) return '';
  return cols.map((c) => colLabel(c, lang)).join(' / ');
}
