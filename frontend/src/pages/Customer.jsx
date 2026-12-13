import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { Crumbs, Grid, Loading, ProductImage } from '../components/Common';

export function Protected({ children, admin }) {
  const { user, loading } = useAuth(); const loc = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to={admin ? '/admin/login' : '/login'} state={{ from: loc.pathname }} replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/admin/login" replace />;
  return children;
}

function PasswordField({ value, onChange, label = 'Password', autoComplete }) {
  const [show, setShow] = useState(false);
  return <label className="form-label fw-semibold w-100 mb-3">{label}<div className="input-group"><input className="form-control" type={show ? 'text' : 'password'} required value={value} onChange={onChange} autoComplete={autoComplete} /><button type="button" className="btn btn-outline-secondary" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div></label>;
}

export function AuthPage({ mode, adminLogin }) {
  const { login, register, user } = useAuth(); const nav = useNavigate(); const loc = useLocation();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  if (user && (!adminLogin || user.role === 'admin')) return <Navigate to={adminLogin ? '/admin' : loc.state?.from || '/account'} replace />;
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (mode === 'register' && f.password !== f.confirm) return setErr('Passwords do not match');
    setBusy(true);
    try {
      const u = mode === 'login' ? await login(f.email, f.password) : await register({ name: f.name, email: f.email, phone: f.phone, password: f.password });
      if (adminLogin && u.role !== 'admin') setErr('This account does not have admin access.');
      else nav(adminLogin ? '/admin' : loc.state?.from || '/account', { replace: true });
    } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  return (
    <div className="authbox card card-body shadow-sm mx-auto my-4">{mode === 'login' && <ul className="nav nav-pills nav-fill mb-3">
      <li className="nav-item"><Link className={`nav-link ${!adminLogin ? 'active' : ''}`} to="/login">Customer login</Link></li>
      <li className="nav-item"><Link className={`nav-link ${adminLogin ? 'active' : ''}`} to="/admin/login">Admin login</Link></li></ul>}
      <h1 className="h4 mb-3">{adminLogin ? 'Admin login' : mode === 'login' ? 'Login' : 'Create account'}</h1>
      <form onSubmit={submit}>
        {mode === 'register' && <label className="form-label fw-semibold w-100 mb-3">Full name<input className="form-control" required value={f.name} onChange={set('name')} autoComplete="name" /></label>}
        <label className="form-label fw-semibold w-100 mb-3">Email<input className="form-control" type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></label>
        {mode === 'register' && <label className="form-label fw-semibold w-100 mb-3">Phone (optional)<input className="form-control" value={f.phone} onChange={set('phone')} autoComplete="tel" /></label>}
        <PasswordField value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        {mode === 'register' && <><PasswordField label="Confirm password" value={f.confirm} onChange={set('confirm')} autoComplete="new-password" /><small>At least 8 characters, with a letter and a number.</small></>}
        {err && <p className="text-danger small" role="alert">{err}</p>}
        <button className="btn btn-shop btn-lg" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
      </form>
      {!adminLogin && <p className="text-center mt-3 mb-0">{mode === 'login' ? <>New customer? <Link to="/register">Create an account</Link> · <Link to="/forgot-password">Forgot password?</Link></> : <>Already registered? <Link to="/login">Log in</Link></>}</p>}
    </div>
  );
}

export function ForgotReset({ reset }) {
  const { token } = useParams(); const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    try { const { data } = reset ? await api.post('/auth/reset-password', { token, password: pw }) : await api.post('/auth/forgot-password', { email }); setMsg(data.message + (data.devResetToken ? ` (dev only: /reset-password/${data.devResetToken})` : '')); }
    catch (x) { setErr(errMsg(x)); }
  };
  return <div className="authbox card card-body shadow-sm mx-auto my-4"><h1>{reset ? 'Choose a new password' : 'Reset your password'}</h1><form onSubmit={submit}>
    {reset ? <PasswordField label="New password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /> : <label className="form-label fw-semibold w-100 mb-3">Email<input className="form-control" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>}
    {err && <p className="text-danger small">{err}</p>}{msg && <p className="text-success">{msg}</p>}<button className="btn btn-shop btn-lg">{reset ? 'Update password' : 'Send reset link'}</button></form></div>;
}

const dt = (d) => new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
export function Account() {
  const { user, setUser, logout } = useAuth(); const { money } = useShop();
  const [orders, setOrders] = useState(null); const [f, setF] = useState({ name: user.name, phone: user.phone || '' }); const [msg, setMsg] = useState('');
  useEffect(() => { api.get('/orders/my-orders').then((r) => setOrders(r.data.orders)); }, []);
  const save = async (e) => { e.preventDefault(); try { const { data } = await api.put('/auth/me', f); setUser(data.user); setMsg('Profile updated'); } catch (x) { setMsg(errMsg(x)); } };
  return (<><Crumbs trail={[['My account']]} /><h1>My account</h1>
    <div className="row g-4">
      <form onSubmit={save} className="col-lg-5"><div className="card card-body"><h3>Profile</h3>
        <label className="form-label fw-semibold w-100 mb-3">Full name<input className="form-control" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
        <label className="form-label fw-semibold w-100 mb-3">Email<input className="form-control" value={user.email} disabled /></label>
        <label className="form-label fw-semibold w-100 mb-3">Phone<input className="form-control" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        {msg && <p className="text-success">{msg}</p>}<button className="btn btn-shop">Save profile</button> <button type="button" className="btn btn-outline-secondary" onClick={logout}>Log out</button></div></form>
      <div className="col-lg-7" id="orders"><div className="card card-body"><h3>Order history</h3>
        {!orders ? <Loading /> : orders.length === 0 ? <p>You have not placed any orders yet. <Link to="/catalog">Start shopping</Link></p> :
          <table className="table table-hover align-middle bg-white"><thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th></tr></thead><tbody>
            {orders.map((o) => <tr key={o._id}><td><Link to={`/orders/${o._id}`}>{o.orderNumber}</Link></td><td>{dt(o.createdAt)}</td><td>{o.status}</td><td>{money(o.total)}</td></tr>)}</tbody></table>}</div></div>
    </div></>);
}

export function OrderDetail({ confirmation }) {
  const { id } = useParams(); const { money } = useShop(); const [o, setO] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api.get(`/orders/${id}`).then((r) => setO(r.data.order)).catch(() => setErr('Order not found.')); }, [id]);
  if (err) return <p className="text-center text-muted py-5">{err}</p>; if (!o) return <Loading />;
  const a = o.shippingAddress;
  return (<div className="narrow-page">
    {confirmation && <div className="alert alert-success"><h1>Thank you! Your order is placed.</h1><p>Order <b>{o.orderNumber}</b> has been received. {o.payment.method === 'cod' ? 'Please keep the amount ready for Cash on Delivery.' : 'Test payment recorded.'}</p></div>}
    {!confirmation && <><Crumbs trail={[['My account', '/account'], [o.orderNumber]]} /><h1>Order {o.orderNumber}</h1></>}
    <p>Status: <b>{o.status}</b> · Placed {dt(o.createdAt)} · Payment: {o.payment.method.toUpperCase()} ({o.payment.status})</p>
    <table className="table table-hover align-middle bg-white"><thead><tr><th>Item</th><th>Qty</th><th>Price</th></tr></thead><tbody>
      {o.items.map((i, n) => <tr key={n}><td>{i.name}{i.variant && <small> – {i.variant}</small>}<br /><small>SKU {i.sku}</small></td><td>{i.quantity}</td><td>{money(i.unitPrice * i.quantity)}</td></tr>)}</tbody>
      <tfoot><tr><td colSpan="2">Subtotal</td><td>{money(o.subtotal)}</td></tr><tr><td colSpan="2">Shipping</td><td>{o.shipping ? money(o.shipping) : 'Free'}</td></tr><tr><td colSpan="2"><b>Total</b></td><td><b>{money(o.total)}</b></td></tr></tfoot></table>
    <h3>Shipping to</h3><p>{a.fullName}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.postalCode}, {a.country}<br />{a.phone}</p>
    <Link className="btn btn-shop" to="/catalog">Continue shopping</Link></div>);
}

export function Wishlist() {
  const { wish, addToCart, toggleWish } = useShop();
  return (<><Crumbs trail={[['Wishlist']]} /><h1>Wishlist</h1>
    {wish.length === 0 ? <p className="text-center text-muted py-5">Your wishlist is empty. <Link to="/catalog">Browse products</Link></p> :
      <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-3">{wish.map((p) => (<div className="col" key={p._id}><article className="card h-100 p-2"><Link to={`/products/${p.slug}`}><ProductImage product={p} /></Link>
        <h3 className="card-title"><Link to={`/products/${p.slug}`}>{p.name.slice(0, 46)}</Link></h3>
        {p.variants.length || p.stock <= 0 ? <Link className="btn btn-shop" to={`/products/${p.slug}`}>{p.stock <= 0 ? 'View' : 'Choose variant'}</Link> : <button className="btn btn-shop" onClick={async () => { if (await addToCart(p)) toggleWish(p); }}>Move to cart</button>}
        <button className="btn btn-link p-0" onClick={() => toggleWish(p)}>Remove</button></article></div>))}</div>}</>);
}

export function CartPage() {
  const { cart, setQty, removeItem, money } = useShop(); const { user } = useAuth(); const nav = useNavigate();
  const shipping = cart.subtotal === 0 || cart.subtotal >= 35 ? 0 : 4.99;
  return (<><Crumbs trail={[['Shopping cart']]} /><h1>Shopping cart</h1>
    {cart.items.length === 0 ? <p className="text-center text-muted py-5">Your cart is empty. <Link to="/catalog">Continue shopping</Link></p> :
      <div className="row g-4"><div className="col-lg-8"><table className="table table-hover align-middle bg-white"><thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th><th /></tr></thead><tbody>
        {cart.items.map((i) => <tr key={i._id}><td><Link to={`/products/${i.product.slug}`}>{i.product.name}</Link>{i.variant && <small> – {i.variant}</small>}{!i.available && <p className="text-danger small">Not enough stock</p>}</td>
          <td>{money(i.unitPrice)}</td><td><input className="form-control form-control-sm d-inline-block qty-w" type="number" min="1" max="99" value={i.quantity} onChange={(e) => Number(e.target.value) >= 1 && setQty(i, Number(e.target.value))} aria-label="Quantity" /></td>
          <td>{money(i.lineTotal)}</td><td><button className="btn btn-link p-0" onClick={() => removeItem(i)}>Remove</button></td></tr>)}</tbody></table></div>
        <div className="col-lg-4"><div className="card card-body"><h3>Order summary</h3><p className="d-flex align-items-center justify-content-between"><span>Subtotal</span><b>{money(cart.subtotal)}</b></p>
          <p className="d-flex align-items-center justify-content-between"><span>Shipping</span><b>{shipping ? money(shipping) : 'Free'}</b></p><p className="d-flex align-items-center justify-content-between fs-5 fw-bold"><span>Total</span><b>{money(cart.subtotal + shipping)}</b></p>
          <button className="btn btn-shop btn-lg" onClick={() => nav(user ? '/checkout' : '/login', { state: { from: '/checkout' } })}>{user ? 'Checkout' : 'Log in to checkout'}</button>
          <small>Final prices and stock are re-checked by the server when you place the order.</small></div></div></div>}</>);
}

export function Checkout() {
  const { cart, money, refreshCart } = useShop(); const { user } = useAuth(); const nav = useNavigate();
  const [a, setA] = useState({ fullName: user.name, phone: user.phone || '', line1: '', line2: '', city: '', state: '', postalCode: '', country: '' });
  const [method, setMethod] = useState('cod'); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const shipping = cart.subtotal >= 35 ? 0 : 4.99;
  if (cart.items.length === 0) return <p className="text-center text-muted py-5">Your cart is empty. <Link to="/catalog">Continue shopping</Link></p>;
  const set = (k) => (e) => setA({ ...a, [k]: e.target.value });
  const place = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const { data } = await api.post('/orders', { shippingAddress: a, paymentMethod: method }); await refreshCart(); nav(`/order-confirmation/${data.order._id}`, { replace: true }); }
    catch (x) { setErr(errMsg(x)); refreshCart(); } finally { setBusy(false); }
  };
  const F = (k, label, req = true, extra = {}) => <label className="form-label fw-semibold w-100 mb-3" key={k}>{label}<input className="form-control" required={req} value={a[k]} onChange={set(k)} {...extra} /></label>;
  return (<><Crumbs trail={[['Cart', '/cart'], ['Checkout']]} /><h1>Checkout</h1>
    <form className="row g-4" onSubmit={place}><div className="col-lg-7"><div className="card card-body"><h3>Shipping address</h3>
      {F("fullName", "Full name")}{F("phone", "Phone", true, { type: "tel" })}{F("line1", "Address")}{F("line2", "Apartment, suite (optional)", false)}
      <div className="d-flex align-items-end gap-3 flex-wrap">{F("city", "City")}{F("state", "State / Province")}</div><div className="d-flex align-items-end gap-3 flex-wrap">{F("postalCode", "Postal code")}{F("country", "Country")}</div>
      <h3>Payment</h3><label className="d-flex align-items-center gap-2 mb-1"><input className="form-check-input" type="radio" checked={method === 'cod'} onChange={() => setMethod('cod')} /> Cash on Delivery</label>
      <label className="d-flex align-items-center gap-2 mb-1"><input className="form-check-input" type="radio" checked={method === 'test'} onChange={() => setMethod('test')} /> Test payment (no real charge)</label></div></div>
      <div className="col-lg-5"><div className="card card-body"><h3>Order summary</h3>{cart.items.map((i) => <p key={i._id} className="d-flex align-items-center justify-content-between"><span>{i.quantity} × {i.product.name.slice(0, 26)}{i.variant && ` (${i.variant})`}</span><span>{money(i.lineTotal)}</span></p>)}
        <hr /><p className="d-flex align-items-center justify-content-between"><span>Subtotal</span><b>{money(cart.subtotal)}</b></p><p className="d-flex align-items-center justify-content-between"><span>Shipping</span><b>{shipping ? money(shipping) : 'Free'}</b></p>
        <p className="d-flex align-items-center justify-content-between fs-5 fw-bold"><span>Total</span><b>{money(cart.subtotal + shipping)}</b></p>{err && <p className="text-danger small" role="alert">{err}</p>}
        <button className="btn btn-shop btn-lg" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button></div></div></form></>);
}

const COPY = {
  about: ['About Us', ['Shoprom is a wholesale store that brings household basics, gadgets, gifts and more together in one place.', 'We work directly with suppliers so you can buy in bulk at low prices and get orders delivered quickly, wherever you are.']],
  privacy: ['Privacy Policy', ['We collect only the information needed to run your account and deliver your orders: your name, email, phone number and shipping address.', 'Passwords are stored hashed, payment card data is never collected in this version, and we do not sell your personal information.']],
  terms: ['Terms of Service', ['By placing an order you agree to provide accurate details and to pay the total shown at checkout.', 'Prices and stock are confirmed when the order is placed. We may cancel orders that cannot be fulfilled and will restock any cancelled items.']],
};
export function Static({ page }) {
  const [t, paras] = COPY[page];
  return <div className="narrow-page"><Crumbs trail={[[t]]} /><h1>{t}</h1>{paras.map((p) => <p key={p}>{p}</p>)}</div>;
}
export function Contact() {
  const [sent, setSent] = useState(false);
  return (<div className="narrow-page"><Crumbs trail={[['Contact Us']]} /><h1>Contact Us</h1><p>Call us on (1800) 000 8808 or send a message.</p>
    {sent ? <p className="text-success">Thanks! We will get back to you shortly.</p> : <form onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
      <label className="form-label fw-semibold w-100 mb-3">Name<input className="form-control" required /></label><label className="form-label fw-semibold w-100 mb-3">Email<input className="form-control" type="email" required /></label><label className="form-label fw-semibold w-100 mb-3">Message<textarea className="form-control" required rows="5" /></label><button className="btn btn-shop btn-lg">Send message</button></form>}</div>);
}