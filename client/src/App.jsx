import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminRegister from "./pages/AdminRegister";
import Tracking from "./pages/Tracking";
import CustomerDashboard from "./pages/CustomerDashboard";
import BookService from "./pages/BookService";
import BookingDetail from "./pages/BookingDetail";
import Wallet from "./pages/Wallet";
import Receipt from "./pages/Receipt";
import ProviderDashboard from "./pages/ProviderDashboard";
import ProviderApply from "./pages/ProviderApply";
import AdminDashboard from "./pages/AdminDashboard";
import AdminProviders from "./pages/AdminProviders";
import Notifications from "./pages/Notifications";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-sahulat-green focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/admin-register" element={<AdminRegister />} />
          <Route path="/track" element={<Tracking />} />
          <Route path="/track/:trackingNumber" element={<Tracking />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/bookings/:id" element={<BookingDetail />} />
            <Route path="/receipt/:paymentId" element={<Receipt />} />
            <Route path="/notifications" element={<Notifications />} />
          </Route>

          <Route element={<ProtectedRoute roles={["customer"]} />}>
            <Route path="/customer" element={<CustomerDashboard />} />
            <Route path="/book" element={<BookService />} />
            <Route path="/wallet" element={<Wallet />} />
          </Route>

          <Route element={<ProtectedRoute roles={["provider"]} />}>
            <Route path="/provider" element={<ProviderDashboard />} />
            <Route path="/provider/apply" element={<ProviderApply />} />
          </Route>

          <Route element={<ProtectedRoute roles={["admin"]} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/providers" element={<AdminProviders />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
