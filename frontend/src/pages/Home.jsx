import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { Grid, Loading } from '../components/Common';


const BRANDS = ['Air Jordan', 'Alexander McQueen', 'Alka-Seltzer', 'Anne Klein', 'Antica Formula', "Burt's Bees", 'Canon', "Chef'n", 'Cressi', 'Douwe Egberts', 'Jack Wolfskin', 'Jameson'];

function Hero({ cols }) {
  const withImg = cols.filter((c) => c.image?.url);
  const slides = (withImg.length ? withImg : cols).slice(0, 8);
  const [i, setI] = useState(0); const [paused, setPaused] = useState(false);
  useEffect(() => { if (slides.length < 2 || paused) return; const t = setInterval(() => setI((x) => (x + 1) % slides.length), 4500); return () => clearInterval(t); }, [slides.length, paused]);
  useEffect(() => { if (i >= slides.length) setI(0); }, [slides.length, i]);
  const go = (n) => setI((n + slides.length) % slides.length);
  const cur = slides[i];
  return (
    <div className="row g-3 mb-3">
      <aside className="col-lg-3 d-none d-lg-block"><div className="list-group h-100 rounded-1">
        <div className="list-group-item bg-primary-subtle text-primary-emphasis fw-semibold">Categories</div>
        {cols.slice(0, 7).map((c) => <Link key={c._id} className="list-group-item list-group-item-action" to={`/collections/${c.slug}`}>{c.name}</Link>)}
        <Link className="list-group-item list-group-item-action text-primary fw-semibold" to="/collections">See all categories</Link></div></aside>
      <div className="col-lg-9"><div className="hero-box rounded-1 border"><div className="row g-0 align-items-center">
        <div className="col-md-5 p-4 p-lg-5 hero-text">
          <h2>We Ship Over 45 Million Products Worldwide</h2>
          <Link className="btn btn-primary btn-lg" to={cur ? `/collections/${cur.slug}` : '/catalog'}>Shop now</Link>
        </div>
        <div className="col-md-7 hero-media position-relative" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className="hero-track" style={{ transform: `translateX(-${i * 100}%)` }}>
            {slides.length === 0 ? <div className="hero-slide"><div className="ph"><span>S</span></div></div> : slides.map((c, n) => (
              <Link key={c._id} className="hero-slide" to={`/collections/${c.slug}`} aria-hidden={n !== i} tabIndex={n === i ? 0 : -1}>
                {c.image?.url ? <img src={c.image.url} alt={c.name} /> : <div className="ph"><span>{c.name[0]}</span></div>}
                <span className="hero-cap">{c.name}</span></Link>))}
          </div>
          {slides.length > 1 && <>
            <div className="hero-ctrl"><button type="button" aria-label="Previous slide" onClick={() => go(i - 1)}>‹</button><button type="button" aria-label="Next slide" onClick={() => go(i + 1)}>›</button></div>
            <div className="dots">{slides.map((c, n) => <button key={c._id} type="button" className={n === i ? 'on' : ''} onClick={() => setI(n)} aria-label={`Slide ${n + 1}`} />)}</div></>}
        </div>
      </div></div></div>
    </div>
  );
}
const Section = ({ title, products, more }) => products?.length ? (
  <section className="mt-5"><div className="d-flex justify-content-between align-items-baseline border-bottom border-primary border-2 pb-2 mb-3"><h2 className="h4 mb-0">{title}</h2>{more && <Link to={more}>View all</Link>}</div><Grid products={products} /></section>) : null;

export default function Home() {
  const [d, setD] = useState(null); const [cols, setCols] = useState([]); const [err, setErr] = useState('');
  useEffect(() => {
    api.get('/products/home').then((r) => setD(r.data)).catch(() => setErr('Could not load products. Is the API running?'));
    api.get('/collections').then((r) => setCols(r.data.collections)).catch(() => {});
  }, []);
  if (err) return <div className="alert alert-danger">{err}</div>;
  if (!d) return <Loading />;
  const gift = [['Trendy Summer', d.deals[0]], ['Top Electronics Deals Picks', d.featured[1] || d.recent[0]], ['50% Off Select Baby Clothing', d.deals[1] || d.recent[1]]];
  return (
    <>
      <Hero cols={cols} />
      <div className="row row-cols-2 row-cols-md-3 row-cols-lg-6 g-2">{cols.slice(0, 6).map((c) => <div className="col" key={c._id}>
        <Link to={`/collections/${c.slug}`} className="card card-body text-center text-dark h-100 py-3">{c.image?.url ? <img className="cat-img" src={c.image.url} alt="" loading="lazy" /> : <span className="cat-ico">{c.name[0]}</span>}<span className="fw-semibold small">{c.name}</span><small className="text-muted">{c.productCount} items</small></Link></div>)}</div>
      <Section title="Today's Deals" products={d.deals} more="/sale" />
      <section className="mt-5"><div className="border-bottom border-primary border-2 pb-2 mb-3"><h2 className="h4 mb-0">Find the perfect gift</h2></div>
        <div className="row g-3">{gift.map(([t, p], n) => p && <div className="col-md-4" key={n}><Link to={`/products/${p.slug}`} className={`gift g${n}`}><h3 className="h5">{t}</h3><span className="fw-semibold">Shop now</span></Link></div>)}</div></section>
      <Section title="Featured" products={d.featured} more="/catalog?sort=popularity" />
      <Section title="Best Sellers" products={d.bestSellers} more="/catalog?sort=popularity" />
      <div className="row g-3 mt-4"><div className="col-md-6"><Link to="/catalog" className="alert alert-light border border-dashed text-center d-block mb-0 text-dark"><b className="d-block fs-6">Free 2-Day Delivery on Millions of Items</b>On orders of $35 or more</Link></div>
        <div className="col-md-6"><Link to="/catalog" className="alert alert-light border border-dashed text-center d-block mb-0 text-dark"><b className="d-block fs-6">Fast Store Pickup.</b>Ready in one hour.</Link></div></div>
      <Section title="Most-viewed items" products={d.mostViewed} more="/catalog?sort=views" />
      <Section title="Sale" products={d.sale} more="/sale" />
      <Section title="Recently added" products={d.recent} more="/catalog" />
      <section className="mt-5"><div className="d-flex justify-content-between align-items-baseline border-bottom border-primary border-2 pb-2 mb-3"><h2 className="h4 mb-0">Shop by brand</h2><Link to="/catalog">See all brands</Link></div>
        <div className="row row-cols-2 row-cols-md-4 row-cols-lg-6 g-2">{BRANDS.map((b) => <div className="col" key={b}><Link className="brand-tile card card-body text-center py-4 h-100 justify-content-center" to={`/catalog?search=${encodeURIComponent(b.split(' ')[0])}`}>{b}</Link></div>)}</div></section>
    </>
  );
}