import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, MapPin, Phone, Star, User } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  FALLBACK_COURT_IMAGE,
  STATUS_META,
  formatHourRange,
  formatVND,
  getSportLabel,
} from '../utils/format';
import TimeSlotGrid from '../components/TimeSlotGrid';
import ReviewSection from '../components/ReviewSection';

export default function CourtDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [court, setCourt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCourt = useCallback(async () => {
    try {
      const res = await api.get(`/courts/${id}`);
      setCourt(res.data.court);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Không tìm thấy thông tin sân'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    fetchCourt();
  }, [fetchCourt]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-72 sm:h-96 rounded-3xl bg-slate-200/70 animate-pulse" />
        <div className="h-64 rounded-2xl bg-slate-200/70 animate-pulse" />
      </div>
    );
  }

  if (error || !court) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4">
        <p className="font-display font-bold text-lg text-slate-900">
          {error || 'Sân không tồn tại'}
        </p>
        <Link
          to="/courts"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại danh sách sân
        </Link>
      </div>
    );
  }

  const statusMeta = STATUS_META[court.status] || STATUS_META.active;
  const ownerIdStr = String(court.ownerId?._id || court.ownerId);
  const isOwnCourt = Boolean(user && String(user._id) === ownerIdStr);

  return (
    <div className="space-y-6">
      <Link
        to="/courts"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-emerald-700"
      >
        <ArrowLeft className="w-4 h-4" />
        Quay lại danh sách sân
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="relative aspect-[16/9] bg-slate-100">
              <img
                src={court.imageUrl || FALLBACK_COURT_IMAGE}
                alt={court.name}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_COURT_IMAGE;
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-lg bg-slate-900/80 text-white text-xs font-semibold">
                  {getSportLabel(court.sportType)}
                </span>
                <span
                  className={`px-3 py-1 rounded-lg border text-xs font-semibold ${statusMeta.className}`}
                >
                  {statusMeta.label}
                </span>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900">
                    {court.name}
                  </h1>
                  <p className="text-sm text-slate-600 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      {court.address} ({court.district})
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-bold tabular-nums">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span>{court.averageRating > 0 ? court.averageRating.toFixed(1) : 'Mới'}</span>
                  <span className="font-normal text-xs text-amber-700">
                    ({court.reviewCount} đánh giá)
                  </span>
                </div>
              </div>

              {court.description && (
                <p className="text-sm text-slate-700 leading-relaxed">{court.description}</p>
              )}

              {court.amenities?.length > 0 && (
                <div className="pt-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                    Tiện ích tại sân
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {court.amenities.map((amenity) => (
                      <span
                        key={amenity}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <TimeSlotGrid court={court} isOwnCourt={isOwnCourt} />
          <ReviewSection
            courtId={court._id}
            isOwnCourt={isOwnCourt}
            onRatingChanged={fetchCourt}
          />
        </div>

        <aside className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 lg:sticky lg:top-24">
            <div className="pb-4 border-b border-slate-100">
              <span className="text-xs font-medium text-slate-500">Đơn giá thuê sân</span>
              <p className="font-display font-extrabold text-3xl text-emerald-700 tabular-nums mt-0.5">
                {formatVND(court.pricePerHour)}
                <span className="text-sm font-medium text-slate-500">/giờ</span>
              </p>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  Giờ hoạt động
                </span>
                <span className="font-semibold tabular-nums">
                  {formatHourRange(court.openHour, court.closeHour)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 inline-flex items-center gap-1.5">
                  <User className="w-4 h-4" />
                  Chủ sân
                </span>
                <span className="font-semibold text-right">
                  {court.ownerId?.name || 'Đang cập nhật'}
                </span>
              </div>
              {court.ownerId?.phone && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 inline-flex items-center gap-1.5">
                    <Phone className="w-4 h-4" />
                    Liên hệ
                  </span>
                  <span className="font-semibold tabular-nums">{court.ownerId.phone}</span>
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-100 text-xs text-emerald-900 leading-relaxed">
              Chọn các khung giờ mong muốn ở bảng bên trái, sau đó vào <strong>Giỏ sân</strong> để xác nhận đặt sân.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
