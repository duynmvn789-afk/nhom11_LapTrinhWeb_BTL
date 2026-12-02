import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  ExternalLink,
  Pencil,
  Plus,
  Power,
  Star,
  Trash2,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  STATUS_META,
  formatHourRange,
  formatVND,
  getSportLabel,
} from '../utils/format';
import CourtFormModal from '../components/CourtFormModal';

export default function OwnerCourtsPage() {
  const { user } = useAuth();
  const [courts, setCourts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourt, setEditingCourt] = useState(null);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchOwnerCourts = useCallback(async () => {
    if (!user?._id) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/courts', {
        params: { ownerId: user._id, status: 'all', limit: 50 },
      });
      setCourts(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Không tải được danh sách sân của bạn'));
    } finally {
      setLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    fetchOwnerCourts();
  }, [fetchOwnerCourts]);

  const handleOpenCreate = () => {
    setEditingCourt(null);
    setModalError('');
    setModalOpen(true);
  };

  const handleOpenEdit = (court) => {
    setEditingCourt(court);
    setModalError('');
    setModalOpen(true);
  };

  const handleSubmitForm = async (payload) => {
    setSubmitting(true);
    setModalError('');
    setError('');
    setNotice('');
    try {
      if (editingCourt) {
        await api.put(`/courts/${editingCourt._id}`, payload);
        setNotice(`Đã cập nhật sân "${payload.name}".`);
      } else {
        await api.post('/courts', payload);
        setNotice(`Đã thêm mới sân "${payload.name}".`);
      }
      setModalOpen(false);
      setEditingCourt(null);
      await fetchOwnerCourts();
    } catch (err) {
      setModalError(getErrorMessage(err, 'Không thể lưu thông tin sân'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (court) => {
    const nextStatus = court.status === 'active' ? 'maintenance' : 'active';
    setError('');
    setNotice('');
    try {
      await api.patch(`/courts/${court._id}/status`, { status: nextStatus });
      setNotice(
        nextStatus === 'active'
          ? `Sân "${court.name}" đã mở hoạt động trở lại.`
          : `Sân "${court.name}" đã chuyển sang chế độ bảo trì.`
      );
      await fetchOwnerCourts();
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể đổi trạng thái sân'));
    }
  };

  const handleDelete = async (court) => {
    if (!window.confirm(`Bạn chắc chắn muốn xóa sân "${court.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/courts/${court._id}`);
      setNotice(`Đã xóa sân "${court.name}".`);
      await fetchOwnerCourts();
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể xóa sân'));
    }
  };

  const activeCount = courts.filter((c) => c.status === 'active').length;
  const maintenanceCount = courts.length - activeCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900">
            Quản lý sân thể thao
          </h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            Tổng <strong>{courts.length}</strong> sân ·{' '}
            <span className="text-emerald-700 font-medium">{activeCount} đang hoạt động</span> ·{' '}
            <span className="text-amber-700 font-medium">{maintenanceCount} bảo trì</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Thêm sân mới
        </button>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : courts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="font-display font-bold text-lg text-slate-900">Bạn chưa có sân nào</p>
          <p className="text-sm text-slate-600">
            Nhấn &ldquo;Thêm sân mới&rdquo; để đăng sân đầu tiên lên hệ thống SânNhanh.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Tên sân & Địa điểm</th>
                  <th className="py-3.5 px-4">Môn</th>
                  <th className="py-3.5 px-4">Giá / Giờ</th>
                  <th className="py-3.5 px-4">Đánh giá</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {courts.map((court) => {
                  const statusMeta = STATUS_META[court.status] || STATUS_META.active;
                  return (
                    <tr key={court._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-semibold text-slate-900">{court.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {court.district} · {formatHourRange(court.openHour, court.closeHour)}
                        </div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap text-slate-700">
                        {getSportLabel(court.sportType)}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap font-bold text-emerald-700 tabular-nums">
                        {formatVND(court.pricePerHour)}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap tabular-nums">
                        <span className="inline-flex items-center gap-1 text-slate-700">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          {court.averageRating > 0 ? court.averageRating.toFixed(1) : '—'}
                          <span className="text-xs text-slate-400">({court.reviewCount})</span>
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-lg border text-xs font-semibold ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/courts/${court._id}`}
                            title="Xem trang công khai"
                            aria-label="Xem trang công khai"
                            className="p-2 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(court)}
                            title={court.status === 'active' ? 'Chuyển bảo trì' : 'Mở hoạt động'}
                            aria-label="Đổi trạng thái hoạt động"
                            className="p-2 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50"
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(court)}
                            title="Sửa thông tin sân"
                            aria-label="Sửa thông tin sân"
                            className="p-2 rounded-lg text-slate-500 hover:text-sky-700 hover:bg-sky-50"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(court)}
                            title="Xóa sân"
                            aria-label="Xóa sân"
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <CourtFormModal
        open={modalOpen}
        initialCourt={editingCourt}
        submitting={submitting}
        serverError={modalError}
        onClose={() => {
          setModalOpen(false);
          setEditingCourt(null);
          setModalError('');
        }}
        onSubmit={handleSubmitForm}
      />
    </div>
  );
}
