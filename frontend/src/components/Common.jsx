import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
const COLORS = ['#eef6fd', '#e3f0fb', '#d8e9f9', '#e8f1fb', '#f2f8fe', '#dcecfa'];
export function ProductImage({ product, index = 0, className = '' }) {
  const img = product.images?.[index]?.url;
  if (img) return <img className={className} src={img} alt={product.name} loading="lazy" />;
  const h = [...product.name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const initials = product.name.split(' ').filter((w) => /^[A-Za-z0-9]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return <div className={`ph ${className}`} role="img" aria-label={product.name} style={{ background: COLORS[(h + index) % COLORS.length] }}><span>{initials}</span></div>;
}
export function Price({ product }) {
  const { money } = useShop();
  if (product.variants?.length) {
    const p = product.variants.map((v) => v.price); const lo = Math.min(...p), hi = Math.max(...p);
    return <div className="price">{lo === hi ? money(lo) : `${money(lo)} – ${money(hi)}`}</div>;
  }
  const sale = product.salePrice > 0 && product.salePrice < product.price;
  return <div className="price">{sale && <s>{money(product.price)}</s>}<span className={sale ? 'sale' : ''}>{money(sale ? product.salePrice : product.price)}</span></div>;
}
export function ProductCard({ product }) {
  const { addToCart, toggleWish, inWish } = useShop();
  const hasVar = product.variants?.length > 0, out = product.stock <= 0;
  const onSale = !hasVar && product.salePrice > 0 && product.salePrice < product.price;
  return (
    <article className="card h-100 product-card">
      <div className="position-relative">
        <Link to={`/products/${product.slug}`}><ProductImage product={product} className="card-img-top" /></Link>
        {onSale && <span className="badge text-bg-primary position-absolute top-0 start-0 m-2">Sale</span>}
        <div className="card-tools position-absolute top-0 end-0 m-2 d-flex flex-column gap-1">
          <button className={`btn btn-light border rounded-circle ${inWish(product._id) ? 'on' : ''}`} onClick={() => toggleWish(product)} aria-label="Add to wishlist" title="Add to the wishlist">♥</button>
          <Link className="btn btn-light border rounded-circle" to={`/products/${product.slug}`} aria-label="Quick view" title="Quick view">⌕</Link>
        </div>
      </div>
      <div className="card-body d-flex flex-column">
        <h3 className="card-title fs-6 fw-semibold"><Link className="text-body" to={`/products/${product.slug}`}>{product.name.length > 46 ? `${product.name.slice(0, 46)}...` : product.name}</Link></h3>
        <Price product={product} />
        <div className="mt-auto pt-2">
          {out ? <button className="btn btn-secondary w-100" disabled>Unavailable</button>
            : hasVar ? <Link className="btn btn-shop w-100" to={`/products/${product.slug}`}>Choose variant</Link>
              : <button className="btn btn-shop w-100" onClick={() => addToCart(product)}>Add to cart</button>}
        </div>
      </div>
    </article>
  );
}
export const Grid = ({ products }) => (products.length
  ? <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-3">{products.map((p) => <div className="col" key={p._id}><ProductCard product={p} /></div>)}</div>
  : <div className="alert alert-info">No products found.</div>);
export const Loading = () => <div className="text-center py-5"><div className="spinner-border text-primary" role="status"><span className="visually-hidden">Loading…</span></div></div>;
export const Crumbs = ({ trail }) => (
  <nav aria-label="breadcrumb"><ol className="breadcrumb"><li className="breadcrumb-item"><Link to="/">Home</Link></li>
    {trail.map(([label, to], i) => <li key={label} className={`breadcrumb-item ${i === trail.length - 1 ? 'active' : ''}`}>{to ? <Link to={to}>{label}</Link> : label}</li>)}</ol></nav>
);