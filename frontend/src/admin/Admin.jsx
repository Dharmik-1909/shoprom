import { Fragment, useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';

const usd = (n) => `$${Number(n || 0).toFixed(2)}`;
const dt = (d) => new Date(d).toLocaleString();
function useLoad(url, params) {
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  const key = JSON.stringify(params || {});
  const reload = useCallback(() => api.get(url, { params }).then((r) => setD(r.data)).catch((e) => setErr(errMsg(e))), [url, key]); // eslint-disable-line
  useEffect(() => { reload(); }, [reload]);
  return [d, reload, err];
}

export function AdminLayout() {
  const { logout } = useAuth(); const nav = useNavigate();
  return (<div className="adm"><aside><Link to="/admin" className="logo">Shop<b>rom</b> <small>admin</small></Link>
    {[['/admin', 'Dashboard'], ['/admin/products', 'Products'], ['/admin/collections', 'Collections'], ['/admin/orders', 'Orders'], ['/admin/customers', 'Customers'], ['/admin/inventory', 'Inventory']].map(([to, l]) => <NavLink key={to} to={to} end={to === '/admin'}>{l}</NavLink>)}
    <Link to="/">← View store</Link><button className="btn btn-link p-0" onClick={async () => { await logout(); nav('/admin/login'); }}>Log out</button></aside>
    <section><Outlet /></section></div>);
}

export function Dashboard() {
  const [d, , err] = useLoad('/admin/stats');
  if (err) return <p className="text-danger small">{err}</p>; if (!d) return <p>Loading…</p>;
  const s = d.stats;
  return (<><h1>Dashboard</h1><div className="row g-3 mb-4">{[['Products', s.products], ['Collections', s.collections], ['Customers', s.customers], ['Total orders', s.orders], ['Pending orders', s.pending], ['Completed orders', s.completed]].map(([l, n]) => <div key={l} className="col-6 col-md-4 col-xl-2"><div className="card card-body text-center"><b className="fs-3 text-primary">{n}</b><span className="text-muted">{l}</span></div></div>)}</div>
    <h3>Recent orders</h3><OrdersTable orders={d.recent} /></>);
}
const OrdersTable = ({ orders }) => orders.length === 0 ? <p>No orders yet.</p> : (
  <table className="table table-hover align-middle bg-white"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Payment</th><th>Status</th><th>Total</th></tr></thead><tbody>
    {orders.map((o) => <tr key={o._id}><td>{o.orderNumber}</td><td>{o.userId?.name || '—'}</td><td>{dt(o.createdAt)}</td><td>{o.payment.method.toUpperCase()} · {o.payment.status}</td><td>{o.status}</td><td>{usd(o.total)}</td></tr>)}</tbody></table>);

export function Products() {
  const [q, setQ] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1);
  const [d, reload, err] = useLoad('/admin/products', { search: q, status, page, limit: 15 });
  const del = async (p) => { if (confirm(`Delete "${p.name}"?`)) { try { await api.delete(`/products/${p._id}`); reload(); } catch (e) { alert(errMsg(e)); } } };
  const toggle = async (p) => { await api.put(`/products/${p._id}`, { status: p.status === 'active' ? 'draft' : 'active' }); reload(); };
  return (<><div className="d-flex align-items-center justify-content-between"><h1>Products</h1><Link className="btn btn-shop" to="/admin/products/new">Add product</Link></div>
    <div className="d-flex align-items-end gap-3 flex-wrap"><input className="form-control" placeholder="Search name or SKU" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /><select className="form-select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option><option value="active">Published</option><option value="draft">Unpublished</option></select></div>
    {err && <p className="text-danger small">{err}</p>}
    {d && <><table className="table table-hover align-middle bg-white"><thead><tr><th>Name</th><th>SKU</th><th>Collection</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead><tbody>
      {d.products.map((p) => <tr key={p._id}><td>{p.name.slice(0, 50)}</td><td>{p.sku}</td><td>{p.collectionId?.name}</td><td>{usd(p.effectivePrice)}</td><td>{p.stock}</td><td>{p.status === 'active' ? 'Published' : 'Unpublished'}</td>
        <td className="text-nowrap acts"><Link to={`/admin/products/${p._id}`}>Edit</Link><button className="btn btn-link p-0" onClick={() => toggle(p)}>{p.status === 'active' ? 'Unpublish' : 'Publish'}</button><button className="btn btn-link p-0 text-danger" onClick={() => del(p)}>Delete</button></td></tr>)}</tbody></table>
      <div className="d-flex justify-content-center align-items-center gap-3 my-4"><button className="btn btn-shop" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {d.page} of {d.pages}</span><button className="btn btn-shop" disabled={page >= d.pages} onClick={() => setPage(page + 1)}>Next</button></div></>}</>);
}

export function ProductForm() {
  const { id } = useParams(); const nav = useNavigate();
  const [cols] = useLoad('/admin/collections');
  const blank = { name: '', description: '', price: '', salePrice: '', collectionId: '', sku: '', stock: 0, status: 'active', featured: false, images: [], variants: [] };
  const [f, setF] = useState(id ? null : blank); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [url, setUrl] = useState('');
  useEffect(() => { if (id) api.get(`/admin/products/${id}`).then((r) => { const p = r.data.product; setF({ ...p, collectionId: p.collectionId, salePrice: p.salePrice ?? '' }); }); }, [id]);
  if (!f || !cols) return <p>Loading…</p>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const hasVar = f.variants.length > 0;
  const upload = async (e) => {
    for (const file of e.target.files) {
      const fd = new FormData(); fd.append('image', file);
      try { const { data } = await api.post('/admin/upload', fd); setF((x) => ({ ...x, images: [...x.images, data.image] })); } catch (x) { setErr(errMsg(x)); }
    }
    e.target.value = '';
  };
  const setVar = (i, k, v) => setF({ ...f, variants: f.variants.map((x, n) => (n === i ? { ...x, [k]: v } : x)) });
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    const body = { ...f, price: Number(f.price) || 0, salePrice: f.salePrice === '' ? null : Number(f.salePrice), stock: Number(f.stock) || 0, variants: f.variants.map((v) => ({ title: v.title, price: Number(v.price), stock: Number(v.stock) || 0 })) };
    try { await (id ? api.put(`/products/${id}`, body) : api.post('/products', body)); nav('/admin/products'); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  return (<><h1>{id ? 'Edit product' : 'Add product'}</h1><form className="card card-body mb-3 admform" onSubmit={save}>
    <label className="form-label fw-semibold w-100 mb-3">Name<input className="form-control" required value={f.name} onChange={set('name')} /></label>
    <label className="form-label fw-semibold w-100 mb-3">Description<textarea className="form-control" rows="4" value={f.description} onChange={set('description')} /></label>
    <div className="d-flex align-items-end gap-3 flex-wrap"><label className="form-label fw-semibold w-100 mb-3">SKU<input className="form-control" required value={f.sku} onChange={set('sku')} /></label>
      <label className="form-label fw-semibold w-100 mb-3">Collection<select className="form-select" required value={f.collectionId?._id || f.collectionId} onChange={set('collectionId')}><option value="">Select…</option>{cols.collections.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label></div>
    {!hasVar && <div className="d-flex align-items-end gap-3 flex-wrap"><label className="form-label fw-semibold w-100 mb-3">Price ($)<input className="form-control" required type="number" min="0" step="0.01" value={f.price} onChange={set('price')} /></label>
      <label className="form-label fw-semibold w-100 mb-3">Sale price ($)<input className="form-control" type="number" min="0" step="0.01" value={f.salePrice} onChange={set('salePrice')} /></label>
      <label className="form-label fw-semibold w-100 mb-3">Stock<input className="form-control" required type="number" min="0" step="1" value={f.stock} onChange={set('stock')} /></label></div>}
    <h3>Variants</h3>{hasVar && <p><small>With variants, price and stock come from the rows below.</small></p>}
    {f.variants.map((v, i) => <div className="d-flex align-items-end gap-3 flex-wrap" key={i}><input className="form-control" placeholder="Title (e.g. Large)" required value={v.title} onChange={(e) => setVar(i, 'title', e.target.value)} /><input className="form-control" type="number" min="0" step="0.01" placeholder="Price" required value={v.price} onChange={(e) => setVar(i, 'price', e.target.value)} /><input className="form-control" type="number" min="0" step="1" placeholder="Stock" required value={v.stock} onChange={(e) => setVar(i, 'stock', e.target.value)} /><button type="button" className="btn btn-link p-0 text-danger" onClick={() => setF({ ...f, variants: f.variants.filter((_, n) => n !== i) })}>Remove</button></div>)}
    <button type="button" className="btn btn-outline-secondary" onClick={() => setF({ ...f, variants: [...f.variants, { title: '', price: '', stock: 0 }] })}>+ Add variant</button>
    <h3>Images</h3><div className="imgs">{f.images.map((im, i) => <div key={i}><img src={im.url} alt="" /><button type="button" className="btn btn-link p-0 text-danger" onClick={() => { if (im.publicId) api.post('/admin/upload/delete', { publicId: im.publicId }).catch(() => { }); setF({ ...f, images: f.images.filter((_, n) => n !== i) }); }}>Remove</button></div>)}</div>
    <input className="form-control" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={upload} />
    <div className="d-flex align-items-end gap-3 flex-wrap"><input className="form-control" placeholder="…or paste an image URL" value={url} onChange={(e) => setUrl(e.target.value)} /><button type="button" className="btn btn-outline-secondary" onClick={() => { if (/^https?:\/\//.test(url)) { setF({ ...f, images: [...f.images, { url, publicId: '' }] }); setUrl(''); } }}>Add URL</button></div>
    <div className="d-flex align-items-end gap-3 flex-wrap"><label className="form-label fw-semibold w-100 mb-3">Status<select className="form-select" value={f.status} onChange={set('status')}><option value="active">Published</option><option value="draft">Unpublished (draft)</option></select></label>
      <label className="d-flex align-items-center gap-2 mb-1"><input className="form-check-input" type="checkbox" checked={f.featured} onChange={set('featured')} /> Featured on home page</label></div>
    {err && <p className="text-danger small" role="alert">{err}</p>}<div className="d-flex align-items-end gap-3 flex-wrap"><button className="btn btn-shop btn-lg" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button><Link to="/admin/products">Cancel</Link></div></form></>);
}

export function Collections() {
  const [imgUrl, setImgUrl] = useState('');
  const [d, reload, err] = useLoad('/admin/collections'); const [edit, setEdit] = useState(null); const [m, setM] = useState('');
  const save = async (e) => { e.preventDefault(); setM(''); try { await (edit._id ? api.put(`/collections/${edit._id}`, edit) : api.post('/collections', edit)); setEdit(null); reload(); } catch (x) { setM(errMsg(x)); } };
  const del = async (c) => { if (confirm(`Delete "${c.name}"?`)) try { await api.delete(`/collections/${c._id}`); reload(); } catch (x) { alert(errMsg(x)); } };
  const upload = async (e) => { const fd = new FormData(); fd.append('image', e.target.files[0]); try { const { data } = await api.post('/admin/upload', fd); setEdit({ ...edit, image: data.image }); } catch (x) { setM(errMsg(x)); } };
  return (<><div className="d-flex align-items-center justify-content-between"><h1>Collections</h1><button className="btn btn-shop" onClick={() => setEdit({ name: '', slug: '', description: '', image: { url: '' }, isActive: true })}>Add collection</button></div>
    {edit && <form className="card card-body mb-3 admform" onSubmit={save}><label className="form-label fw-semibold w-100 mb-3">Name<input className="form-control" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
      <label className="form-label fw-semibold w-100 mb-3">Slug (unique, optional)<input className="form-control" value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} /></label>
      <label className="form-label fw-semibold w-100 mb-3">Description<textarea className="form-control" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></label>
      <label className="form-label fw-semibold w-100 mb-3">Banner image<input className="form-control" type="file" accept="image/*" onChange={upload} /></label>{edit.image?.url && <div className="mb-3"><img className="thumb" src={edit.image.url} alt="" /> <button type="button" className="btn btn-link text-danger p-0 ms-2" onClick={() => setEdit({ ...edit, image: { url: '', publicId: '' } })}>Remove image</button></div>}
      <div className="d-flex gap-2 mb-3"><input className="form-control" placeholder="…or paste an image URL" value={imgUrl} onChange={(e) => setImgUrl(e.target.value)} aria-label="Banner image URL" />
        <button type="button" className="btn btn-outline-secondary" onClick={() => { if (/^https?:\/\//.test(imgUrl.trim())) { setEdit({ ...edit, image: { url: imgUrl.trim(), publicId: '' } }); setImgUrl(''); setM(''); } else setM('Enter a valid image URL starting with http:// or https://'); }}>Add URL</button></div>
      <label className="d-flex align-items-center gap-2 mb-1"><input className="form-check-input" type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} /> Active</label>
      {m && <p className="text-danger small">{m}</p>}<div className="d-flex align-items-end gap-3 flex-wrap"><button className="btn btn-shop">Save</button><button type="button" className="btn btn-link p-0" onClick={() => setEdit(null)}>Cancel</button></div></form>}
    {err && <p className="text-danger small">{err}</p>}{d && <table className="table table-hover align-middle bg-white"><thead><tr><th>Name</th><th>Slug</th><th>Products</th><th>Status</th><th /></tr></thead><tbody>
      {d.collections.map((c) => <tr key={c._id}><td>{c.name}</td><td>{c.slug}</td><td>{c.productCount}</td><td>{c.isActive ? 'Active' : 'Inactive'}</td><td className="text-nowrap acts"><button className="btn btn-link p-0" onClick={() => setEdit(c)}>Edit</button><button className="btn btn-link p-0 text-danger" onClick={() => del(c)}>Delete</button></td></tr>)}</tbody></table>}</>);
}

const STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
export function Orders() {
  const [status, setStatus] = useState(''); const [page, setPage] = useState(1); const [open, setOpen] = useState(null);
  const [d, reload, err] = useLoad('/orders', { status, page });
  const change = async (o, s) => { try { await api.put(`/orders/${o._id}/status`, { status: s }); reload(); } catch (x) { alert(errMsg(x)); } };
  return (<><h1>Orders</h1><select className="form-select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
    {err && <p className="text-danger small">{err}</p>}{d && <><table className="table table-hover align-middle bg-white"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Payment</th><th>Total</th><th>Status</th></tr></thead><tbody>
      {d.orders.map((o) => <Fragment key={o._id}><tr><td><button className="btn btn-link p-0" onClick={() => setOpen(open === o._id ? null : o._id)}>{o.orderNumber}</button></td><td>{o.userId?.name}<br /><small>{o.userId?.email}</small></td><td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td><td>{o.payment.method.toUpperCase()} · {o.payment.status}</td><td>{usd(o.total)}</td>
        <td><select className="form-select" value={o.status} disabled={o.status === 'Cancelled'} onChange={(e) => change(o, e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></td></tr>
        {open === o._id && <tr><td colSpan="6" className="table-light">{o.items.map((i, n) => <div key={n}>{i.quantity} × {i.name}{i.variant && ` (${i.variant})`} @ {usd(i.unitPrice)}</div>)}<p>Ship to: {o.shippingAddress.fullName}, {o.shippingAddress.line1}, {o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.postalCode}, {o.shippingAddress.country} · {o.shippingAddress.phone}</p></td></tr>}</Fragment>)}</tbody></table>
      <div className="d-flex justify-content-center align-items-center gap-3 my-4"><button className="btn btn-shop" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {d.page} of {d.pages}</span><button className="btn btn-shop" disabled={page >= d.pages} onClick={() => setPage(page + 1)}>Next</button></div></>}</>);
}

export function Customers() {
  const [d, , err] = useLoad('/admin/customers'); const [sel, setSel] = useState(null); const [orders, setOrders] = useState([]);
  const view = async (c) => { setSel(c); const { data } = await api.get(`/admin/customers/${c._id}/orders`); setOrders(data.orders); };
  return (<><h1>Customers</h1>{err && <p className="text-danger small">{err}</p>}{d && <table className="table table-hover align-middle bg-white"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Orders</th><th>Spent</th></tr></thead><tbody>
    {d.customers.map((c) => <tr key={c._id}><td><button className="btn btn-link p-0" onClick={() => view(c)}>{c.name}</button></td><td>{c.email}</td><td>{c.phone}</td><td>{dt(c.createdAt)}</td><td>{c.orders}</td><td>{usd(c.spent)}</td></tr>)}</tbody></table>}
    {sel && <div className="card card-body mb-3"><h3>Orders by {sel.name}</h3>{orders.length === 0 ? <p>No orders.</p> : orders.map((o) => <p key={o._id}>{o.orderNumber} · {o.status} · {usd(o.total)} · {dt(o.createdAt)}</p>)}</div>}</>);
}

export function Inventory() {
  const [d, reload, err] = useLoad('/admin/inventory'); const [vals, setVals] = useState({});
  const save = async (p) => {
    const body = p.variants.length ? { variants: Object.fromEntries(p.variants.map((v) => [v.title, Number(vals[`${p._id}|${v.title}`] ?? v.stock)])) } : { stock: Number(vals[p._id] ?? p.stock) };
    try { await api.put(`/admin/inventory/${p._id}`, body); reload(); } catch (x) { alert(errMsg(x)); }
  };
  return (<><h1>Inventory</h1>{err && <p className="text-danger small">{err}</p>}{d && <table className="table table-hover align-middle bg-white"><thead><tr><th>Product</th><th>SKU</th><th>Stock</th><th /></tr></thead><tbody>
    {d.products.map((p) => <tr key={p._id} className={p.stock <= 0 ? 'low' : ''}><td>{p.name.slice(0, 50)}</td><td>{p.sku}</td>
      <td>{p.variants.length ? p.variants.map((v) => <div key={v.title}>{v.title}: <input className="form-control form-control-sm d-inline-block qty-w" type="number" min="0" step="1" defaultValue={v.stock} onChange={(e) => setVals({ ...vals, [`${p._id}|${v.title}`]: e.target.value })} /></div>) : <input className="form-control form-control-sm d-inline-block qty-w" type="number" min="0" step="1" defaultValue={p.stock} onChange={(e) => setVals({ ...vals, [p._id]: e.target.value })} />}</td>
      <td><button className="btn btn-shop" onClick={() => save(p)}>Update</button></td></tr>)}</tbody></table>}</>);
}