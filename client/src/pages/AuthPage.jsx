import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, LogIn, Shield, Trophy, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from;

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'customer',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
  }, [mode]);

  if (user) {
    return <Navigate to={user.role === 'owner' ? '/owner/courts' : '/courts'} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = isRegister
        ? await register(form)
        : await login(form.email, form.password);

      if (redirectTo) {
        navigate(redirectTo, { replace: true });
      } else {
        navigate(user.role === 'owner' ? '/owner/courts' : '/courts', { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err, isRegister ? 'Đăng ký thất bại' : 'Đăng nhập thất bại'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email) => {
    setForm((prev) => ({ ...prev, email, password: 'password123' }));
    setError('');
  };

  return (
    <div className="max-w-md mx-auto py-4 sm:py-8">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <span className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto">
            <Trophy className="w-6 h-6" />
          </span>
          <h1 className="font-display font-extrabold text-2xl text-slate-900">
            {isRegister ? 'Tạo tài khoản SânNhanh' : 'Chào mừng quay lại'}
          </h1>
          <p className="text-sm text-slate-600">
            {isRegister
              ? 'Đăng ký với tư cách Khách đặt sân hoặc Chủ sân thể thao.'
              : 'Đăng nhập để đặt sân, theo dõi lịch sử hoặc quản lý cụm sân.'}
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100">
          <Link
            to="/login"
            className={`py-2 text-center rounded-lg text-sm font-semibold transition-colors ${
              !isRegister ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đăng nhập
          </Link>
          <Link
            to="/register"
            className={`py-2 text-center rounded-lg text-sm font-semibold transition-colors ${
              isRegister ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đăng ký
          </Link>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-slate-700 mb-1">
                  Họ và tên
                </label>
                <input
                  id="auth-name"
                  name="name"
                  required
                  minLength={2}
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Nguyễn Văn A"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="auth-phone" className="block text-sm font-medium text-slate-700 mb-1">
                  Số điện thoại
                </label>
                <input
                  id="auth-phone"
                  name="phone"
                  required
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="0912345678"
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="auth-role" className="block text-sm font-medium text-slate-700 mb-1">
                  Vai trò tài khoản
                </label>
                <select
                  id="auth-role"
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="customer">Khách hàng (Đặt sân & đánh giá)</option>
                  <option value="owner">Chủ sân (Quản lý sân & thống kê)</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="ban@sannhanh.vn"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700 mb-1">
              Mật khẩu
            </label>
            <input
              id="auth-password"
              name="password"
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={handleChange}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-colors disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isRegister ? (
              <UserPlus className="w-4 h-4" />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
            {isRegister ? 'Tạo tài khoản' : 'Đăng nhập'}
          </button>
        </form>

        {!isRegister && (
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-emerald-600" />
              Điền nhanh tài khoản demo (mật khẩu: password123)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('khach1@sannhanh.vn')}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
              >
                Khách hàng mẫu
              </button>
              <button
                type="button"
                onClick={() => fillDemo('owner@sannhanh.vn')}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
              >
                Chủ sân mẫu
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
