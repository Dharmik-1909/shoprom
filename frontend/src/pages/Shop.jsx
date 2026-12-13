import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useShop } from '../context/ShopContext';
import { Crumbs, Grid, Loading, ProductImage } from '../components/Common';

export function Collections() {
  const [cols, setCols] = useState(null);
  useEffect(() => { api.get('/collections').then((r) => setCols(r.data.collections)); }, []);
  if (!cols) return <Loading />;
  return (<><Crumbs trail={[['Collections']]} /><h1 className="h3 mb-3">Collections</h1>
    {cols.length === 0 ? <div className="alert alert-info">No collections yet.</div> : <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-3">{cols.map((c) => (
      <div className="col" key={c._id}><Link to={`/collections/${c.slug}`} className="colcard card h-100 text-center text-dark pb-3">
        {c.image?.url ? <img className="card-img-top" src={c.image.url} alt="" loading="lazy" /> : <div className="ph"><span>{c.name[0]}</span></div>}
        <h3 className="h6 mt-3 mb-1">{c.name}</h3><small className="text-muted">{c.productCount} products</small></Link></div>))}</div>}</>);
}

export function Catalog({ mode }) {
  const { slug } = useParams();
  const [sp, setSp] = useSearchParams();
  const [data, setData] = useState(null); const [err, setErr] = useState('');
  const [min, setMin] = useState(sp.get('minPrice') || ''); const [max, setMax] = useState(sp.get('maxPrice') || '');
  const qs = sp.toString();
  useEffect(() => {
    setData(null); setErr('');
    const params = new URLSearchParams(qs); params.set('limit', '12');
    if (mode === 'sale') params.set('sale', 'true');
    api.get(slug ? `/collections/${slug}` : '/products', { params }).then((r) => setData(r.data)).catch((e) => setErr(e.response?.status === 404 ? 'Collection not found.' : errMsg(e)));
  }, [qs, slug, mode]);
  const set = (k, v) => { const n = new URLSearchParams(qs); v ? n.set(k, v) : n.delete(k); n.delete('page'); setSp(n); };
  const title = slug ? data?.collection?.name : mode === 'sale' ? 'Sale' : sp.get('search') ? `Search results for "${sp.get('search')}"` : 'Catalog';
  if (err) return <div className="alert alert-danger">{err}</div>;
  const page = Number(sp.get('page') || 1);
  return (
    <>
      <Crumbs trail={slug ? [['Collections', '/collections'], [title || '…']] : [[title || 'Catalog']]} />
      {data?.collection && <div className="d-flex gap-3 align-items-center mb-3">{data.collection.image?.url && <img src={data.collection.image.url} alt="" style={{ width: 240 }} className="rounded" />}<div><h1 className="h3">{title}</h1><p className="mb-0">{data.collection.description}</p></div></div>}
      {!slug && <h1 className="h3 mb-3">{title}</h1>}
      <div className="row g-4">
        <aside className="col-lg-3"><div className="card card-body">
          <h6>Price</h6>
          <div className="d-flex gap-2 mb-2"><input className="form-control" type="number" min="0" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} aria-label="Minimum price" /><input className="form-control" type="number" min="0" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} aria-label="Maximum price" /></div>
          <button className="btn btn-shop btn-sm mb-3" onClick={() => { const n = new URLSearchParams(qs); min ? n.set('minPrice', min) : n.delete('minPrice'); max ? n.set('maxPrice', max) : n.delete('maxPrice'); n.delete('page'); setSp(n); }}>Apply</button>
          <h6>Availability</h6>
          {[['', 'All'], ['in', 'In stock'], ['out', 'Out of stock']].map(([v, l]) => <div className="form-check" key={v}><input className="form-check-input" type="radio" id={`av${v}`} name="av" checked={(sp.get('availability') || '') === v} onChange={() => set('availability', v)} /><label className="form-check-label" htmlFor={`av${v}`}>{l}</label></div>)}
        </div></aside>
        <section className="col-lg-9">
          <div className="d-flex justify-content-between align-items-center mb-3"><span className="text-muted">{data ? `${data.total} product(s)` : ''}</span>
            <div className="d-flex align-items-center gap-2"><label htmlFor="sort" className="text-nowrap">Sort by</label><select id="sort" className="form-select form-select-sm" value={sp.get('sort') || 'newest'} onChange={(e) => set('sort', e.target.value)}>
              <option value="newest">Newest</option><option value="price-asc">Price, low to high</option><option value="price-desc">Price, high to low</option><option value="popularity">Popularity</option></select></div></div>
          {!data ? <Loading /> : <><Grid products={data.products} />
            {data.pages > 1 && <nav className="mt-4" aria-label="Pagination"><ul className="pagination justify-content-center">
              <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}><button className="page-link" onClick={() => set('page', page - 1)}>Previous</button></li>
              <li className="page-item active"><span className="page-link">Page {data.page} of {data.pages}</span></li>
              <li className={`page-item ${page >= data.pages ? 'disabled' : ''}`}><button className="page-link" onClick={() => set('page', page + 1)}>Next</button></li></ul></nav>}</>}
        </section>
      </div>
    </>
  );
}

export function ProductPage() {
  const { slug } = useParams();
  const { addToCart, toggleWish, inWish, money } = useShop();
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  const [img, setImg] = useState(0); const [variant, setVariant] = useState(''); const [qty, setQty] = useState(1);
  useEffect(() => { setD(null); setImg(0); setQty(1); api.get(`/products/${slug}`).then((r) => { setD(r.data); setVariant(r.data.product.variants[0]?.title || ''); }).catch(() => setErr('Product not found.')); window.scrollTo(0, 0); }, [slug]);
  if (err) return <div className="alert alert-danger">{err}</div>;
  if (!d) return <Loading />;
  const p = d.product, v = p.variants.find((x) => x.title === variant);
  const stock = v ? v.stock : p.stock;
  const sale = !v && p.salePrice > 0 && p.salePrice < p.price;
  const shown = v ? v.price : sale ? p.salePrice : p.price;
  return (
    <>
      <Crumbs trail={[[p.collectionId.name, `/collections/${p.collectionId.slug}`], [p.name]]} />
      <div className="row g-4">
        <div className="col-md-6">
          <div className="border rounded overflow-hidden"><ProductImage product={p} index={img} className="w-100" /></div>
          {p.images.length > 1 && <div className="thumbs d-flex gap-2 mt-2">{p.images.map((_, n) => <button key={n} className={`btn border ${n === img ? 'on' : ''}`} onClick={() => setImg(n)}><ProductImage product={p} index={n} className="w-100" /></button>)}</div>}
        </div>
        <div className="col-md-6">
          <h1 className="h3">{p.name}</h1>
          <p className="text-muted mb-1">SKU: {p.sku} <span className={`badge ms-2 ${stock > 0 ? 'text-bg-success' : 'text-bg-danger'}`}>{stock > 0 ? `In stock (${stock})` : 'Out of stock'}</span></p>
          <div className="price big">{sale && <s>{money(p.price)}</s>}<span className={sale ? 'sale' : ''}>{money(shown)}</span></div>
          {p.variants.length > 0 && <div className="mb-3"><label className="form-label fw-semibold" htmlFor="opt">Option</label><select id="opt" className="form-select" value={variant} onChange={(e) => { setVariant(e.target.value); setQty(1); }}>{p.variants.map((x) => <option key={x.title} value={x.title} disabled={x.stock <= 0}>{x.title} – {money(x.price)}{x.stock <= 0 ? ' (sold out)' : ''}</option>)}</select></div>}
          <div className="d-flex flex-wrap gap-2 my-4">
            <input className="form-control" style={{ maxWidth: 90 }} type="number" min="1" max={Math.max(1, stock)} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(stock || 1, Number(e.target.value) || 1)))} aria-label="Quantity" />
            <button className="btn btn-shop btn-lg" disabled={stock <= 0} onClick={() => addToCart(p, variant, qty)}>{stock > 0 ? 'Add to cart' : 'Unavailable'}</button>
            <button className={`btn btn-outline-secondary ${inWish(p._id) ? 'text-danger' : ''}`} onClick={() => toggleWish(p)}>{inWish(p._id) ? '♥ In wishlist' : '♡ Add to wishlist'}</button>
          </div>
          <h2 className="h6">Description</h2><p>{p.description}</p>
        </div>
      </div>
      {d.related.length > 0 && <section className="mt-5"><div className="border-bottom border-primary border-2 pb-2 mb-3"><h2 className="h4 mb-0">Related products</h2></div><Grid products={d.related} /></section>}
    </>
  );
}
