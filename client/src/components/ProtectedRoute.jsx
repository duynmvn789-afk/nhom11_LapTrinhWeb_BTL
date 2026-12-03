import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, roles }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="flex items-center gap-2 text-slate-600 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
          <span>Đang xác thực phiên JWT...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="max-w-lg mx-auto my-8 bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-4">
        <span className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </span>
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
            Lỗi 403 · Phân quyền truy cập
          </p>
          <h1 className="font-display font-extrabold text-xl text-slate-900">
            Bạn không có quyền truy cập trang này
          </h1>
          <p className="text-sm text-slate-600">
            Chức năng này chỉ dành cho tài khoản{' '}
            <strong>{roles.includes('owner') ? 'Chủ sân' : 'Khách hàng'}</strong>.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 pt-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            Về trang chủ
          </Link>
          <Link
            to="/courts"
            className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            Tìm sân
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
