import { useEffect } from 'react';
import { Route, Routes, useLocation } from './router';
import Footer from './components/Footer';
import Header from './components/header/Header';
import Toast from './components/Toast';
import AiTryOnModal from './components/modals/AiTryOnModal';
import BookingModal from './components/modals/BookingModal';
import FilterModal from './components/modals/FilterModal';
import MasterModal from './components/modals/MasterModal';
import PaymentModal from './components/modals/PaymentModal';
import ReceiptModal from './components/modals/ReceiptModal';
import WishlistModal from './components/modals/WishlistModal';
import Bookings from './pages/Bookings';
import Explore from './pages/Explore';
import Freelancers from './pages/Freelancers';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import ProductDetail from './pages/ProductDetail';
import Products from './pages/Products';
import VendorDetail from './pages/VendorDetail';
import VendorPortal from './pages/VendorPortal';
import Vendors from './pages/Vendors';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Block body on purpose: newer browsers return a Promise from scrollTo.
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Header />
      <main id="main-container">
        <Routes>
          <Route path="/" element={<Explore />} />
          <Route path="/salons" element={<Vendors />} />
          <Route path="/salons/:id" element={<VendorDetail />} />
          <Route path="/masters" element={<Freelancers />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/partner" element={<VendorPortal />} />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <AiTryOnModal />
      <BookingModal />
      <PaymentModal />
      <ReceiptModal />
      <FilterModal />
      <MasterModal />
      <WishlistModal />
      <Toast />
      <Footer />
    </>
  );
}
