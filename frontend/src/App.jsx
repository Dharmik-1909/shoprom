import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import { Catalog, Collections, ProductPage } from './pages/Shop';
import { Account, AuthPage, CartPage, Checkout, Contact, ForgotReset, OrderDetail, Protected, Static, Wishlist } from './pages/Customer';
import * as A from './admin/Admin';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="catalog" element={<Catalog />} />
        <Route path="sale" element={<Catalog mode="sale" />} />
        <Route path="collections" element={<Collections />} />
        <Route path="collections/:slug" element={<Catalog />} />
        <Route path="products/:slug" element={<ProductPage />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="forgot-password" element={<ForgotReset />} />
        <Route path="reset-password/:token" element={<ForgotReset reset />} />
        <Route path="account" element={<Protected><Account /></Protected>} />
        <Route path="account/orders" element={<Navigate to="/account#orders" replace />} />
        <Route path="orders/:id" element={<Protected><OrderDetail /></Protected>} />
        <Route path="order-confirmation/:id" element={<Protected><OrderDetail confirmation /></Protected>} />
        <Route path="wishlist" element={<Protected><Wishlist /></Protected>} />
        <Route path="cart" element={<CartPage />} />
        <Route path="checkout" element={<Protected><Checkout /></Protected>} />
        <Route path="about" element={<Static page="about" />} />
        <Route path="contact" element={<Contact />} />
        <Route path="privacy-policy" element={<Static page="privacy" />} />
        <Route path="terms" element={<Static page="terms" />} />
        <Route path="admin/login" element={<AuthPage mode="login" adminLogin />} />
        <Route path="*" element={<p className="empty">Page not found.</p>} />
      </Route>
      <Route path="admin" element={<Protected admin><A.AdminLayout /></Protected>}>
        <Route index element={<A.Dashboard />} />
        <Route path="products" element={<A.Products />} />
        <Route path="products/new" element={<A.ProductForm />} />
        <Route path="products/:id" element={<A.ProductForm />} />
        <Route path="collections" element={<A.Collections />} />
        <Route path="orders" element={<A.Orders />} />
        <Route path="customers" element={<A.Customers />} />
        <Route path="inventory" element={<A.Inventory />} />
      </Route>
    </Routes>
  );
}
