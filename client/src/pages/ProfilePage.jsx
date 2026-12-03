import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Loader2, Save, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function ProfilePage() {
  const { user, isOwner, updateProfile, deleteAccount } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    currentPassword: '',
    password: '',
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setNotice('');
    setError('');
    if (form.password.trim() && !form.currentPassword.trim()) {
      setError('Vui lòng nhập mật khẩu hiện tại để đổi mật khẩu mới.');
      return;
    }
    setSaving(true);
    try {
      const payload = { name: form.name, phone: form.phone };
      if (form.password.trim()) {
        payload.currentPassword = form.currentPassword;
        payload.password = form.password.trim();
      }
      await updateProfile(payload);
      setForm((prev) => ({ ...prev, currentPassword: '', password: '' }));
      setNotice('Đã cập nhật thông tin tài khoản thành công.');
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể cập nhật hồ sơ'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (
      !window.confirm(
        'Bạn chắc chắn muốn xóa vĩnh viễn tài khoản này? Các đơn đặt sắp tới (nếu là khách) sẽ tự động bị hủy.'
      )
    ) {
      return;
    }
    setError('');
    setDeleting(true);
    try {
      await deleteAccount();
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể xóa tài khoản'));
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center gap-4">
        <span className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 font-display font-bold text-xl flex items-center justify-center shrink-0">
          {user?.name?.charAt(0)?.toUpperCase() || <User className="w-6 h-6" />}
        </span>
        <div>
          <h1 className="font-display font-extrabold text-2xl text-slate-900">{user?.name}</h1>
          <p className="text-sm text-slate-600">
            {user?.email} ·{' '}
            <span className="font-semibold text-emerald-700">
              {isOwner ? 'Tài khoản Chủ sân' : 'Tài khoản Khách hàng'}
            </span>
          </p>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
      >
        <h2 className="font-display font-bold text-lg text-slate-900">
          Cập nhật thông tin cá nhân
        </h2>

        <div>
          <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700 mb-1">
            Họ và tên
          </label>
          <input
            id="profile-name"
            required
            minLength={2}
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label htmlFor="profile-phone" className="block text-sm font-medium text-slate-700 mb-1">
            Số điện thoại
          </label>
          <input
            id="profile-phone"
            required
            value={form.phone}
            onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
            className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Đổi mật khẩu (tùy chọn)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-current-password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Mật khẩu hiện tại
              </label>
              <input
                id="profile-current-password"
                type="password"
                value={form.currentPassword}
                onChange={(e) => setForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
                placeholder="Nhập khi muốn đổi mật khẩu"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="profile-password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Mật khẩu mới
              </label>
              <input
                id="profile-password"
                type="password"
                minLength={6}
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Lưu thay đổi
          </button>
        </div>
      </form>

      <section className="bg-white rounded-2xl border border-rose-200 p-6 space-y-3">
        <h2 className="font-display font-bold text-base text-rose-700 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />
          Vùng nguy hiểm — Xóa tài khoản
        </h2>
        <p className="text-sm text-slate-600">
          {isOwner
            ? 'Tài khoản Chủ sân cần xóa toàn bộ sân đang quản lý trước khi xóa tài khoản.'
            : 'Xóa tài khoản sẽ tự động hủy các đơn đặt sân trong tương lai và xóa đánh giá bạn đã viết.'}
        </p>
        <button
          type="button"
          disabled={deleting}
          onClick={handleDelete}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-60"
        >
          {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          Xóa vĩnh viễn tài khoản
        </button>
      </section>
    </div>
  );
}
