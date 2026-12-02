import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import CourtsPage from './pages/CourtsPage';
import CourtDetailPage from './pages/CourtDetailPage';
import BookingCartPage from './pages/BookingCartPage';
import BookingHistoryPage from './pages/BookingHistoryPage';
import AuthPage from './pages/AuthPage';
import ProfilePage from './pages/ProfilePage';
import OwnerCourtsPage from './pages/OwnerCourtsPage';
import OwnerStatsPage from './pages/OwnerStatsPage';
import PaymentPage from './pages/PaymentPage';

function NotFoundPage() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4 max-w-lg mx-auto">
      <p className="font-display font-extrabold text-5xl text-emerald-600 tabular-nums">404</p>
      <h1 className="font-display font-bold text-xl text-slate-900">Không tìm thấy trang</h1>
      <p className="text-sm text-slate-600">
        Đường dẫn bạn truy cập không tồn tại hoặc đã được thay đổi.
      </p>
      <Link
        to="/"
        className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
      >
        Về trang chủ
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/courts" element={<CourtsPage />} />
        <Route path="/courts/:id" element={<CourtDetailPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />

        <Route
          path="/cart"
          element={
            <ProtectedRoute>
              <BookingCartPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment/:paymentCode"
          element={
            <ProtectedRoute>
              <PaymentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/bookings"
          element={
            <ProtectedRoute>
              <BookingHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner/courts"
          element={
            <ProtectedRoute roles={['owner']}>
              <OwnerCourtsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner/stats"
          element={
            <ProtectedRoute roles={['owner']}>
              <OwnerStatsPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
