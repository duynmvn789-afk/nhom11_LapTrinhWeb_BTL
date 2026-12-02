import { Link } from 'react-router-dom';
import { Clock, MapPin, Star, ArrowUpRight } from 'lucide-react';
import {
  FALLBACK_COURT_IMAGE,
  STATUS_META,
  formatHourRange,
  formatVND,
  getSportLabel,
} from '../utils/format';

export default function CourtCard({ court }) {
  const statusInfo = STATUS_META[court.status] || STATUS_META.active;

  return (
    <Link
      to={`/courts/${court._id}`}
      className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:border-emerald-300 hover:shadow-md transition-all duration-200 flex flex-col"
    >
      <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
        <img
          src={court.imageUrl || FALLBACK_COURT_IMAGE}
          alt={court.name}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_COURT_IMAGE;
          }}
          className="w-full h-full object-cover transition-opacity duration-200 group-hover:opacity-95"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-xs text-white text-xs font-semibold">
            {getSportLabel(court.sportType)}
          </span>
          {court.status !== 'active' && (
            <span className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${statusInfo.className}`}>
              {statusInfo.label}
            </span>
          )}
        </div>
        <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur-xs text-slate-900 text-xs font-bold flex items-center gap-1 shadow-xs tabular-nums">
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          <span>{court.averageRating > 0 ? court.averageRating.toFixed(1) : 'Mới'}</span>
          {court.reviewCount > 0 && (
            <span className="text-slate-500 font-normal">({court.reviewCount})</span>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <h3 className="font-display font-bold text-base sm:text-lg text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-1">
            {court.name}
          </h3>
          <div className="flex items-start gap-1.5 text-sm text-slate-600">
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span className="line-clamp-1">
              {court.district} · {court.address}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Mở cửa {formatHourRange(court.openHour, court.closeHour)}</span>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <span className="text-xs text-slate-500 block">Giá thuê</span>
            <span className="font-display font-extrabold text-lg text-emerald-700 tabular-nums">
              {formatVND(court.pricePerHour)}
              <span className="text-xs font-medium text-slate-500">/giờ</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-orange-500 text-white text-xs sm:text-sm font-semibold group-hover:bg-orange-600 transition-colors">
            Xem lịch
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
