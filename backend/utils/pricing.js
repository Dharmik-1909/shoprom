const effective = (p) => (p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price);
// Resolve the server-trusted unit price + stock for a product/variant pair.
function resolve(product, variantTitle = '') {
  if (product.variants && product.variants.length) {
    const v = product.variants.find((x) => x.title === variantTitle);
    if (!v) return null;
    return { unitPrice: v.price, stock: v.stock, variant: v.title };
  }
  return { unitPrice: effective(product), stock: product.stock, variant: '' };
}
const FREE_SHIPPING_OVER = 35;
const SHIPPING_FEE = 4.99;
const shippingFor = (subtotal) => (subtotal === 0 || subtotal >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE);
const round2 = (n) => Math.round(n * 100) / 100;
module.exports = { effective, resolve, shippingFor, round2, FREE_SHIPPING_OVER, SHIPPING_FEE };
