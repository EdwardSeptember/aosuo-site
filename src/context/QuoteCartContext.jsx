import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const Ctx = createContext(null);
const STORAGE_KEY = 'aosuo_quote_cart_v1';
const MAX_QTY = 99999;

const cleanQty = (n) => {
  const v = Math.floor(Number(n));
  if (!Number.isFinite(v) || v < 1) return 1;
  return Math.min(v, MAX_QTY);
};

function readStorage() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.id === 'string')
      .map((x) => ({ id: x.id, spec: typeof x.spec === 'string' ? x.spec : '', qty: cleanQty(x.qty) }));
  } catch (err) {
    return [];
  }
}

const keyOf = (id, spec) => `${id}::${spec}`;

export function QuoteCartProvider({ children }) {
  const [items, setItems] = useState(readStorage);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (err) {
      /* storage unavailable */
    }
  }, [items]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const showToast = useCallback((payload) => {
    setToast(payload);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const add = useCallback(({ id, spec = '', qty = 1, label = '' }) => {
    const q = cleanQty(qty);
    setItems((list) => {
      const i = list.findIndex((x) => x.id === id && x.spec === spec);
      if (i >= 0) {
        const next = list.slice();
        next[i] = { ...next[i], qty: cleanQty(next[i].qty + q) };
        return next;
      }
      return [...list, { id, spec, qty: q }];
    });
    showToast({ label });
  }, [showToast]);

  const setQty = useCallback((id, spec, qty) => {
    setItems((list) => list.map((x) => (x.id === id && x.spec === spec ? { ...x, qty: cleanQty(qty) } : x)));
  }, []);

  const remove = useCallback((id, spec) => {
    setItems((list) => list.filter((x) => !(x.id === id && x.spec === spec)));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const dismissToast = useCallback(() => setToast(null), []);

  // 徽标按「产品种数」计：同一款的多个规格各算一种
  const count = items.length;
  const totalQty = useMemo(() => items.reduce((s, x) => s + x.qty, 0), [items]);

  const value = useMemo(
    () => ({
      items, count, totalQty,
      add, setQty, remove, clear,
      open, setOpen,
      toast, showToast, dismissToast,
      keyOf,
    }),
    [items, count, totalQty, add, setQty, remove, clear, open, toast, showToast, dismissToast]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useQuoteCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useQuoteCart must be used within QuoteCartProvider');
  return ctx;
}
