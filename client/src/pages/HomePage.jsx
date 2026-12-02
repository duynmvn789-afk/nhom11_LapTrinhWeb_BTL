import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { resetFilters, setFilter } from '../store/courtFilterSlice';
import { SPORT_OPTIONS } from '../utils/format';
import CourtCard from '../components/CourtCard';

export default function HomePage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [keyword, setKeyword] = useState('');
  const [sport, setSport] = useState('all');
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFeatured = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/courts', { params: { sort: 'rating_desc', limit: 6 } });
      setFeatured(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Không tải được danh sách sân nổi bật'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeatured();
  }, [loadFeatured]);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    dispatch(resetFilters());
    dispatch(setFilter({ search: keyword.trim(), sport }));
    navigate('/courts');
  };

  const handlePickSport = (value) => {
    dispatch(resetFilters());
    dispatch(setFilter({ sport: value }));
    navigate('/courts');
  };

  return (
    <div className="space-y-12 sm:space-y-16">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-700 text-white px-6 py-10 sm:px-10 sm:py-14 shadow-md">
        <div className="max-w-3xl space-y-5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-xs text-xs sm:text-sm font-medium text-emerald-50">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Kiểm tra lịch trống tức thì · Chặn trùng khung giờ tự động</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight leading-tight">
            Đặt sân thể thao chuẩn giờ, không lo trùng lịch
          </h1>
          <p className="text-emerald-50/90 text-sm sm:text-base max-w-2xl leading-relaxed">
            Tìm sân bóng đá, cầu lông, pickleball, tennis hay bóng rổ gần bạn. Xem khung giờ trống theo ngày và chốt lịch chỉ trong vài bước.
          </p>

          <form
            onSubmit={handleQuickSearch}
            className="bg-white rounded-2xl p-2.5 sm:p-3 shadow-lg flex flex-col sm:flex-row items-stretch gap-2.5 text-slate-900"
          >
            <div className="flex-1 flex items-center gap-2 px-3 min-h-[44px]">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <label htmlFor="hero-search" className="sr-only">
                Tìm tên sân hoặc quận
              </label>
              <input
                id="hero-search"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Nhập tên sân, quận (VD: Cầu Giấy, Mỹ Đình)..."
                className="w-full text-sm bg-transparent focus:outline-none placeholder:text-slate-400"
              />
            </div>

            <div className="sm:w-44 sm:border-l sm:border-slate-200 sm:pl-2">
              <label htmlFor="hero-sport" className="sr-only">
                Chọn môn thể thao
              </label>
              <select
                id="hero-sport"
                value={sport}
                onChange={(e) => setSport(e.target.value)}
                className="w-full h-full min-h-[44px] px-3 rounded-xl bg-slate-50 sm:bg-transparent text-sm font-medium text-slate-700 focus:outline-none"
              >
                {SPORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition-colors shrink-0"
            >
              Tìm sân ngay
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {SPORT_OPTIONS.filter((s) => s.value !== 'all').map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => handlePickSport(item.value)}
                className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs sm:text-sm font-medium text-white transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">
              Sân nổi bật được đánh giá cao
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Sẵn sàng đặt theo khung giờ hôm nay và những ngày tới.
            </p>
          </div>
          <Link
            to="/courts"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Xem tất cả sân
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-80 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center space-y-3">
            <p className="text-sm text-rose-700 font-medium">{error}</p>
            <button
              type="button"
              onClick={loadFeatured}
              className="inline-flex items-center px-4 py-2 min-h-[40px] rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700"
            >
              Thử tải lại
            </button>
          </div>
        ) : featured.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
            <p className="font-display font-bold text-slate-900">Hiện chưa có sân nào mở đặt</p>
            <p className="text-sm text-slate-600">
              Vui lòng quay lại sau hoặc đăng nhập Chủ sân để thêm sân mới.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((court) => (
              <CourtCard key={court._id} court={court} />
            ))}
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            icon: Clock3,
            title: '1. Xem lịch trống theo giờ',
            desc: 'Chọn ngày chơi và kiểm tra chính xác khung giờ nào còn trống hoặc đã có người đặt.',
          },
          {
            icon: CalendarCheck2,
            title: '2. Gom khung giờ vào giỏ',
            desc: 'Chọn nhiều khung giờ liên tiếp hoặc nhiều sân khác nhau trong cùng một lần xác nhận.',
          },
          {
            icon: ShieldCheck,
            title: '3. Đổi giờ & hủy linh hoạt',
            desc: 'Theo dõi lịch sử đặt sân, đổi khung giờ còn trống hoặc hủy trước giờ chơi dễ dàng.',
          },
        ].map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.title}
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3"
            >
              <span className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </span>
              <h3 className="font-display font-bold text-base text-slate-900">{step.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
            </div>
          );
        })}
      </section>

      <section className="rounded-3xl bg-slate-900 text-white p-7 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <p className="text-emerald-400 text-xs font-semibold uppercase tracking-wider">
            Dành cho Chủ sân thể thao
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-3xl">
            Quản lý sân & theo dõi doanh thu minh bạch
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Đăng ký tài khoản Chủ sân để thêm/sửa sân, chuyển trạng thái bảo trì, xác nhận đơn đặt và xem biểu đồ doanh thu trực quan.
          </p>
        </div>
        <Link
          to="/register"
          className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors shrink-0"
        >
          <CheckCircle2 className="w-4 h-4" />
          Bắt đầu ngay
        </Link>
      </section>
    </div>
  );
}
