import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ChevronLeft, ChevronRight, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import {
  resetFilters,
  selectCourtFilter,
  setFilter,
  setPage,
} from '../store/courtFilterSlice';
import { SPORT_OPTIONS } from '../utils/format';
import CourtCard from '../components/CourtCard';

export default function CourtsPage() {
  const dispatch = useDispatch();
  const filters = useSelector(selectCourtFilter);

  const [courts, setCourts] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 6, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = {
      page: filters.page,
      limit: 6,
      sort: filters.sort,
    };
    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.sport !== 'all') params.sport = filters.sport;
    if (filters.district !== 'all') params.district = filters.district;
    if (filters.minPrice !== '') params.minPrice = filters.minPrice;
    if (filters.maxPrice !== '') params.maxPrice = filters.maxPrice;

    api
      .get('/courts', { params })
      .then((res) => {
        if (!active) return;
        setCourts(res.data.data || []);
        setDistricts(res.data.districts || []);
        setPagination(res.data.pagination || { total: 0, page: 1, limit: 6, totalPages: 1 });
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Không tải được danh sách sân'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900">
            Danh sách sân thể thao
          </h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            Tìm thấy <strong>{pagination.total}</strong> sân đang mở đặt lịch
          </p>
        </div>

        <button
          type="button"
          onClick={() => dispatch(resetFilters())}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
        >
          <RotateCcw className="w-4 h-4" />
          Đặt lại bộ lọc
        </button>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
          <span>Tìm kiếm & Bộ lọc</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <label htmlFor="filter-search" className="block text-xs font-medium text-slate-600 mb-1">
              Từ khóa
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="filter-search"
                type="text"
                value={filters.search}
                onChange={(e) => dispatch(setFilter({ search: e.target.value }))}
                placeholder="Tên sân, đường, quận..."
                className="w-full pl-9 pr-3 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-sport" className="block text-xs font-medium text-slate-600 mb-1">
              Môn thể thao
            </label>
            <select
              id="filter-sport"
              value={filters.sport}
              onChange={(e) => dispatch(setFilter({ sport: e.target.value }))}
              className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {SPORT_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-district" className="block text-xs font-medium text-slate-600 mb-1">
              Khu vực
            </label>
            <select
              id="filter-district"
              value={filters.district}
              onChange={(e) => dispatch(setFilter({ district: e.target.value }))}
              className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">Tất cả khu vực</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-600 mb-1">
              Giá tối đa (VNĐ/giờ)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              step={50000}
              value={filters.maxPrice}
              onChange={(e) => dispatch(setFilter({ maxPrice: e.target.value }))}
              placeholder="VD: 300000"
              className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-xs font-medium text-slate-600 mb-1">
              Sắp xếp
            </label>
            <select
              id="filter-sort"
              value={filters.sort}
              onChange={(e) => dispatch(setFilter({ sort: e.target.value }))}
              className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="newest">Mới nhất</option>
              <option value="rating_desc">Đánh giá cao nhất</option>
              <option value="price_asc">Giá tăng dần</option>
              <option value="price_desc">Giá giảm dần</option>
            </select>
          </div>
        </div>
      </section>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-80 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : courts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="font-display font-bold text-lg text-slate-900">
            Không tìm thấy sân phù hợp
          </p>
          <p className="text-sm text-slate-600">
            Hãy thử nới lỏng mức giá hoặc đặt lại bộ lọc để xem toàn bộ sân đang hoạt động.
          </p>
          <button
            type="button"
            onClick={() => dispatch(resetFilters())}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            <RotateCcw className="w-4 h-4" />
            Xem tất cả sân
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courts.map((court) => (
              <CourtCard key={court._id} court={court} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => dispatch(setPage(pagination.page - 1))}
                className="inline-flex items-center gap-1 px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                Trước
              </button>
              <span className="px-4 py-2 text-sm font-semibold text-slate-700 tabular-nums">
                Trang {pagination.page} / {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => dispatch(setPage(pagination.page + 1))}
                className="inline-flex items-center gap-1 px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Sau
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
