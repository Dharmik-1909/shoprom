import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';

function Header() {
  const { user, logout } = useAuth();
  const { cart, money, currency, pickCurrency, currencies, removeItem } = useShop();
  const [cols, setCols] = useState([]); const [q, setQ] = useState(''); const nav = useNavigate();
  useEffect(() => { api.get('/collections').then((r) => setCols(r.data.collections)).catch(() => { }); }, []);
  const search = (e) => { e.preventDefault(); nav(`/catalog?search=${encodeURIComponent(q.trim())}`); };
  const half = Math.ceil(cols.length / 2);
  const colLinks = (list) => list.map((c) => <Link key={c._id} className="dropdown-item px-0" to={`/collections/${c.slug}`}>{c.name}</Link>);
  return (
    <header>
      <div className="bg-light border-bottom small"><div className="container d-flex flex-wrap justify-content-between align-items-center py-1 gap-2">
        <span>Order online or call us (1800) 000 8808</span>
        <div className="d-flex align-items-center gap-3">
          {user ? <><Link to="/account">{user.name.split(' ')[0]}</Link>{user.role === 'admin' && <Link to="/admin">Admin</Link>}<button className="btn btn-link btn-sm p-0" onClick={logout}>Log out</button></> : <><Link to="/login">Customer login</Link><Link to="/admin/login">Admin login</Link><Link to="/register">Register</Link></>}
          <Link to="/wishlist">Wishlist</Link>
          <select className="form-select form-select-sm" aria-label="Currency" value={currency} onChange={(e) => pickCurrency(e.target.value)}>{currencies.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
      </div></div>
      <div className="container py-3"><div className="row align-items-center g-3">
        <div className="col-auto"><Link to="/" className="logo">Shop<b>rom</b></Link></div>
        <div className="col-12 col-md order-3 order-md-2"><form className="input-group" onSubmit={search} role="search">
          <input className="form-control" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search products" /><button className="btn btn-primary">Search</button></form></div>
        <div className="col-auto ms-auto order-2 order-md-3"><div className="dropdown minicart">
          <Link className="btn btn-outline-secondary" to="/cart"><b>My Cart:</b> {cart.count} item(s)</Link>
          <div className="dropdown-menu dropdown-menu-end p-3">
            {cart.items.length === 0 ? <p className="mb-0">It appears that your cart is currently empty</p> : <>
              {cart.items.slice(0, 4).map((i) => <div className="d-flex justify-content-between gap-2 small mb-2" key={i._id}><Link to={`/products/${i.product.slug}`}>{i.product.name.slice(0, 26)}</Link><span className="text-nowrap">{i.quantity} × {money(i.unitPrice)}</span><button className="btn-close" style={{ fontSize: 10 }} onClick={() => removeItem(i)} aria-label="Remove" /></div>)}
              <div className="d-flex justify-content-between border-top pt-2 mb-3"><b>Subtotal</b><b>{money(cart.subtotal)}</b></div>
              <div className="d-flex gap-2"><Link className="btn btn-outline-secondary btn-sm flex-fill" to="/cart">View cart</Link><Link className="btn btn-shop btn-sm flex-fill" to="/checkout">Checkout</Link></div></>}
          </div></div></div>
      </div></div>
      <nav className="navbar navbar-expand-lg main-nav py-0"><div className="container">
        <button className="navbar-toggler my-2" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav" aria-controls="mainNav" aria-expanded="false" aria-label="Toggle navigation"><span className="navbar-toggler-icon" /></button>
        <div className="collapse navbar-collapse" id="mainNav"><ul className="navbar-nav">
          <li className="nav-item"><NavLink className="nav-link px-3 py-3" to="/" end>Home</NavLink></li>
          <li className="nav-item dropdown"><NavLink className="nav-link px-3 py-3" to="/catalog">Catalog</NavLink>
            <div className="dropdown-menu mega p-3"><div><h6>Catalog #1</h6>{colLinks(cols.slice(0, half))}</div><div><h6>Catalog #2</h6>{colLinks(cols.slice(half))}</div></div></li>
          <li className="nav-item dropdown"><NavLink className="nav-link px-3 py-3" to="/collections">Collections</NavLink>
            <div className="dropdown-menu mega p-3"><div>{colLinks(cols)}</div></div></li>
          <li className="nav-item"><NavLink className="nav-link px-3 py-3" to="/sale">Sale</NavLink></li>
          <li className="nav-item"><NavLink className="nav-link px-3 py-3" to="/about">About</NavLink></li>
          <li className="nav-item"><NavLink className="nav-link px-3 py-3" to="/contact">Contact</NavLink></li>
        </ul></div>
      </div></nav>
    </header>
  );
}

function Footer() {
  const [cols, setCols] = useState([]); const [email, setEmail] = useState(''); const [done, setDone] = useState(false);
  useEffect(() => { api.get('/collections').then((r) => setCols(r.data.collections.slice(0, 8))).catch(() => { }); }, []);
  const L = (to, t) => <Link className="d-block py-1" to={to}>{t}</Link>;
  return (
    <footer className="footer-light mt-5">
      <div className="subscribe-band py-4"><div className="container"><div className="row align-items-center g-3">
        <div className="col-lg-7"><h5 className="mb-0">Subscribe to our emails for coupons, deals and more</h5></div>
        <div className="col-lg-5">{done ? <p className="mb-0">You have successfully subscribed!</p> : <form className="input-group" onSubmit={(e) => { e.preventDefault(); setDone(true); }}>
          <input className="form-control" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" aria-label="Email address" /><button className="btn btn-primary">Subscribe</button></form>}</div>
      </div></div></div>
      <div className="container py-5"><div className="row g-4">
        <div className="col-lg-4"><h6 className="fw-semibold">About our company</h6><p className="small">Everything you need in one place: household basics, gadgets, gifts and more at wholesale prices. All-in-one-shop, a way to save your time and money.</p></div>
        <div className="col-6 col-lg-3"><h6 className="fw-semibold">Categories</h6>{cols.map((c) => L(`/collections/${c.slug}`, c.name))}</div>
        <div className="col-6 col-lg-2"><h6 className="fw-semibold">Information</h6>{L('/about', 'About Us')}{L('/catalog', 'Catalog')}{L('/contact', 'Contact Us')}{L('/collections', 'Collections')}{L('/privacy-policy', 'Privacy Policy')}{L('/terms', 'Terms of Service')}</div>
        <div className="col-lg-3"><h6 className="fw-semibold">My Account</h6>{L('/account', 'My Account')}{L('/login', 'Customer login')}{L('/admin/login', 'Admin login')}{L('/account/orders', 'My Orders')}{L('/wishlist', 'Wishlist')}
          <div className="social d-flex gap-2 mt-3"><a href="https://facebook.com" aria-label="Facebook">f</a><a href="https://twitter.com" aria-label="Twitter">t</a><a href="https://instagram.com" aria-label="Instagram">i</a></div></div>
      </div></div>
      <div className="border-top py-3 small"><div className="container">©Shoprom. All rights reserved.</div></div>
    </footer>
  );
}
export default function Layout() { return <><Header /><main className="container py-4"><Outlet /></main><Footer /></>; }