import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from './AuthContext';
const Ctx = createContext();
export const useShop = () => useContext(Ctx);
const RATES = { USD: ['$', 1], EUR: ['€', 0.92], GBP: ['£', 0.79] }; // display-only conversion; orders are always charged in USD
const load = () => { try { return JSON.parse(localStorage.getItem('guest_cart')) || []; } catch { return []; } };
const empty = { items: [], subtotal: 0, count: 0 };

export function ShopProvider({ children }) {
  const { user, loading } = useAuth();
  const [cart, setCart] = useState(empty);
  const [wish, setWish] = useState([]);
  const [toast, setToast] = useState('');
  const [currency, setCurrency] = useState(localStorage.getItem('currency') || 'USD');
  const notify = (m) => { setToast(m); setTimeout(() => setToast(''), 2600); };
  const money = (n) => `${RATES[currency][0]}${(Number(n || 0) * RATES[currency][1]).toFixed(2)}`;
  const pickCurrency = (c) => { setCurrency(c); localStorage.setItem('currency', c); };

  const guestToCart = (list) => {
    const items = list.map((g) => ({ _id: `${g.productId}|${g.variant}`, variant: g.variant, quantity: g.quantity, unitPrice: g.unitPrice, lineTotal: g.unitPrice * g.quantity, available: true, product: g.product }));
    return { items, subtotal: items.reduce((s, i) => s + i.lineTotal, 0), count: items.reduce((s, i) => s + i.quantity, 0) };
  };
  const saveGuest = (list) => { localStorage.setItem('guest_cart', JSON.stringify(list)); setCart(guestToCart(list)); };

  const sync = useCallback(async () => {
    if (!user) { setCart(guestToCart(load())); setWish([]); return; }
    const guest = load();
    const { data } = guest.length
      ? await api.post('/cart/merge', { items: guest.map(({ productId, variant, quantity }) => ({ productId, variant, quantity })) })
      : await api.get('/cart');
    if (guest.length) localStorage.removeItem('guest_cart');
    setCart(data.cart);
    api.get('/wishlist').then((r) => setWish(r.data.products));
  }, [user]);
  useEffect(() => { if (!loading) sync().catch(() => {}); }, [loading, sync]);

  const addToCart = async (product, variant = '', quantity = 1) => {
    try {
      if (user) { const { data } = await api.post('/cart', { productId: product._id, variant, quantity }); setCart(data.cart); }
      else {
        const v = product.variants?.find((x) => x.title === variant);
        const unitPrice = v ? v.price : product.effectivePrice;
        const list = load(); const hit = list.find((g) => g.productId === product._id && g.variant === variant);
        if (hit) hit.quantity += quantity; else list.push({ productId: product._id, variant, quantity, unitPrice, product: { _id: product._id, name: product.name, slug: product.slug, sku: product.sku, image: product.images?.[0]?.url || '' } });
        saveGuest(list);
      }
      notify(`Added "${product.name.slice(0, 40)}" to cart`); return true;
    } catch (e) { notify(errMsg(e)); return false; }
  };
  const setQty = async (item, quantity) => {
    try {
      if (user) { const { data } = await api.put(`/cart/${item._id}`, { quantity }); setCart(data.cart); }
      else saveGuest(load().map((g) => (`${g.productId}|${g.variant}` === item._id ? { ...g, quantity } : g)));
    } catch (e) { notify(errMsg(e)); }
  };
  const removeItem = async (item) => {
    if (user) { const { data } = await api.delete(`/cart/${item._id}`); setCart(data.cart); }
    else saveGuest(load().filter((g) => `${g.productId}|${g.variant}` !== item._id));
  };
  const inWish = (id) => wish.some((p) => p._id === id);
  const toggleWish = async (product) => {
    if (!user) { notify('Please log in to use your wishlist'); return false; }
    try {
      const { data } = inWish(product._id) ? await api.delete(`/wishlist/${product._id}`) : await api.post('/wishlist', { productId: product._id });
      setWish(data.products);
    } catch (e) { notify(errMsg(e)); }
  };
  return (
    <Ctx.Provider value={{ cart, setCart, wish, inWish, toggleWish, addToCart, setQty, removeItem, money, currency, pickCurrency, currencies: Object.keys(RATES), notify, refreshCart: sync }}>
      {children}
      {toast && <div className="toast-msg alert alert-dark shadow py-2 px-4 mb-0" role="status">{toast}</div>}
    </Ctx.Provider>
  );
}
