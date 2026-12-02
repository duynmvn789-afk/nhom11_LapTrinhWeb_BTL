import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarClock,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { selectCartCount } from '../store/bookingCartSlice';

export default function Layout() {
  const { user, isOwner, logout } = useAuth();
  const cartCount = useSelector(selectCartCount);
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
      isActive
        ? 'bg-emerald-50 text-emerald-700'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3">
        <div className="max-w-7xl mx-auto bg-white/90 backdrop-blur-md border border-slate-200 rounded-2xl shadow-sm px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-slate-900 font-display font-extrabold text-lg tracking-tight shrink-0"
          >
            <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <Trophy className="w-5 h-5" />
            </span>
            <span>
              Sân<span className="text-emerald-600">Nhanh</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Điều hướng chính">
            <NavLink to="/" end className={navLinkClass}>
              Trang chủ
            </NavLink>
            <NavLink to="/courts" className={navLinkClass}>
              <Search className="w-4 h-4" />
              Tìm sân
            </NavLink>
            {user && (
              <NavLink to="/bookings" className={navLinkClass}>
                <CalendarClock className="w-4 h-4" />
                Lịch sử đặt
              </NavLink>
            )}
            {isOwner && (
              <>
                <NavLink to="/owner/courts" className={navLinkClass}>
                  <Building2 className="w-4 h-4" />
                  Quản lý sân
                </NavLink>
                <NavLink to="/owner/stats" className={navLinkClass}>
                  <BarChart3 className="w-4 h-4" />
                  Thống kê
                </NavLink>
              </>
            )}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            {(!isOwner || cartCount > 0) && (
              <Link
                to="/cart"
                className="relative inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/60 transition-colors duration-200"
              >
                <ShoppingBag className="w-4 h-4 text-emerald-600" />
                <span>Giỏ sân</span>
                {cartCount > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-slate-100 transition-colors duration-200"
                >
                  <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-sm flex items-center justify-center">
                    {user.name?.charAt(0)?.toUpperCase() || <User className="w-4 h-4" />}
                  </span>
                  <div className="text-left leading-tight">
                    <p className="text-sm font-semibold text-slate-900 max-w-[140px] truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {isOwner ? 'Chủ sân' : 'Khách hàng'}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Đăng xuất"
                  aria-label="Đăng xuất"
                  className="p-2.5 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors duration-200"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors duration-200"
              >
                <LogIn className="w-4 h-4" />
                Đăng nhập
              </Link>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-2">
            {(!isOwner || cartCount > 0) && (
              <Link
                to="/cart"
                aria-label="Giỏ đặt sân"
                className="relative p-2.5 min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 text-slate-700 flex items-center justify-center"
              >
                <ShoppingBag className="w-5 h-5 text-emerald-600" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Mở menu điều hướng"
              className="p-2.5 min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 text-slate-700 flex items-center justify-center"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden max-w-7xl mx-auto mt-2 bg-white border border-slate-200 rounded-2xl shadow-lg p-3 space-y-1">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Trang chủ
            </NavLink>
            <NavLink to="/courts" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <Search className="w-4 h-4" />
              Tìm sân thể thao
            </NavLink>
            {user && (
              <NavLink to="/bookings" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <CalendarClock className="w-4 h-4" />
                Lịch sử đặt sân
              </NavLink>
            )}
            {isOwner && (
              <>
                <NavLink to="/owner/courts" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <Building2 className="w-4 h-4" />
                  Quản lý sân
                </NavLink>
                <NavLink to="/owner/stats" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <BarChart3 className="w-4 h-4" />
                  Thống kê doanh thu
                </NavLink>
              </>
            )}
            <div className="pt-2 mt-2 border-t border-slate-200 flex flex-col gap-1">
              {user ? (
                <>
                  <NavLink to="/profile" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                    <User className="w-4 h-4" />
                    Hồ sơ ({user.name})
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left inline-flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="w-4 h-4" />
                    Đăng xuất
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
                >
                  <LogIn className="w-4 h-4" />
                  Đăng nhập / Đăng ký
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </span>
            <div>
              <p className="font-display font-bold text-slate-900">SânNhanh</p>
              <p className="text-xs text-slate-500">
                Đặt sân thể thao nhanh chóng — Bài tập lớn nhóm 4 sinh viên
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
            <Link to="/courts" className="hover:text-emerald-600 transition-colors">
              Khám phá sân
            </Link>
            {!isOwner && (
              <Link to="/cart" className="hover:text-emerald-600 transition-colors">
                Giỏ đặt sân
              </Link>
            )}
            <Link
              to={user ? '/profile' : '/login'}
              className="hover:text-emerald-600 transition-colors"
            >
              {user ? 'Hồ sơ cá nhân' : 'Đăng nhập'}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
