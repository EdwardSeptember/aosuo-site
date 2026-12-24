// 产品变体合并：同一型号只差材质后缀（-SS / -Ti / -AL）的几款，在列表里合并成一张卡片，
// 由用户选择材质后再进入对应型号的详情页。
// 只有写在 MERGED_GROUPS 里的组才会合并，其它同后缀产品保持原样，方便逐组开启。

export const MATERIALS = {
  SS: { zh: '不锈钢', en: 'Stainless steel' },
  TI: { zh: '钛合金', en: 'Titanium alloy' },
  AL: { zh: '铝合金', en: 'Aluminum alloy' },
};

// 已启用合并的组：分类::基础型号 + 允许并入的材质后缀
// 只合并「图片相同、名称相同、仅材质不同」的款式；3A21-AL 是另一款产品（外形/图片都不同），单独保留
export const MERGED_GROUPS = [
  { key: 'knee-joints::4A20', materials: ['SS', 'TI'] },
  { key: 'knee-joints::4A30', materials: ['SS', 'TI'] },
  { key: 'knee-joints::3A17', materials: ['SS', 'TI'] },
  { key: 'knee-joints::3A15', materials: ['SS', 'TI'] },
  { key: 'knee-joints::3A21', materials: ['SS', 'TI'] },
];

// "4A20-SS" -> { base: "4A20", suffix: "SS", raw: "SS" }；无后缀或后缀不认识时返回 null
export function splitModel(model) {
  const m = /^(.+)-([A-Za-z]{1,3})$/.exec(String(model || '').trim());
  if (!m) return null;
  const raw = m[2];
  const suffix = raw.toUpperCase();
  if (!MATERIALS[suffix]) return null;
  return { base: m[1], suffix, raw };
}

export const materialLabel = (suffix, lang) => (MATERIALS[suffix] ? MATERIALS[suffix][lang] || MATERIALS[suffix].en : suffix);

// 把 allProducts 整理成「目录条目」：
//   普通产品 -> { key, cat, base, variants: [p], default: p }
//   合并组   -> { key, cat, base, variants: [p1, p2, ...], default: p1 }
export function buildCatalog(products) {
  const out = [];
  const groups = new Map();
  for (const p of products) {
    const sm = splitModel(p.model);
    const key = sm ? `${p.cat}::${sm.base}` : null;
    const group = key ? MERGED_GROUPS.find((g) => g.key === key && g.materials.includes(sm.suffix)) : null;
    if (group) {
      if (!groups.has(key)) {
        const entry = { key, cat: p.cat, base: sm.base, variants: [] };
        groups.set(key, entry);
        out.push(entry);
      }
      groups.get(key).variants.push(p);
    } else {
      out.push({ key: p.id, cat: p.cat, base: p.model || '', variants: [p] });
    }
  }
  return out.map((e) => ({ ...e, default: e.variants[0] }));
}

// 某个产品所属的全部变体（不属于合并组时只有它自己）
export function variantsOf(product, catalog) {
  if (!product) return [];
  const entry = catalog.find((e) => e.variants.some((v) => v.id === product.id));
  return entry ? entry.variants : [product];
}
