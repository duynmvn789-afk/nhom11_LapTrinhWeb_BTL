import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MessageSquare, Pencil, Star, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ReviewSection({ courtId, isOwnCourt, onRatingChanged }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const fetchReviews = async () => {
    try {
      const res = await api.get(`/reviews/court/${courtId}`);
      setReviews(res.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Không tải được đánh giá'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [courtId]);

  const myReview = user
    ? reviews.find((r) => String(r.userId?._id || r.userId) === String(user._id))
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      if (editingId) {
        await api.put(`/reviews/${editingId}`, { rating, comment });
        setNotice('Đã cập nhật đánh giá của bạn.');
      } else {
        await api.post('/reviews', { courtId, rating, comment });
        setNotice('Cảm ơn bạn đã gửi đánh giá!');
      }
      setEditingId(null);
      setComment('');
      setRating(5);
      await fetchReviews();
      if (onRatingChanged) onRatingChanged();
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể lưu đánh giá'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (rev) => {
    setEditingId(rev._id);
    setRating(rev.rating);
    setComment(rev.comment);
    setError('');
    setNotice('');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn chắc chắn muốn xóa đánh giá này?')) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/reviews/${id}`);
      if (editingId === id) {
        setEditingId(null);
        setComment('');
        setRating(5);
      }
      setNotice('Đã xóa đánh giá.');
      await fetchReviews();
      if (onRatingChanged) onRatingChanged();
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể xóa đánh giá'));
    }
  };

  const showForm = user && !isOwnCourt && (!myReview || Boolean(editingId));

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-emerald-600" />
          Đánh giá từ người chơi ({reviews.length})
        </h2>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {notice}
        </div>
      )}

      {!user && (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span>Đăng nhập để chia sẻ trải nghiệm về sân thể thao này.</span>
          <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
            Đăng nhập ngay
          </Link>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-800">
              {editingId ? 'Chỉnh sửa đánh giá của bạn' : 'Viết đánh giá của bạn'}
            </span>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Chọn số sao">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`${star} sao`}
                  className="p-1.5 rounded-lg hover:bg-amber-50 transition-colors"
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= rating
                        ? 'text-amber-500 fill-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="review-comment" className="sr-only">
              Nội dung đánh giá
            </label>
            <textarea
              id="review-comment"
              required
              minLength={3}
              maxLength={500}
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Nhận xét về mặt sân, ánh sáng, bãi gửi xe hoặc thái độ phục vụ..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setComment('');
                  setRating(5);
                }}
                className="px-4 py-2 min-h-[40px] rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-white"
              >
                Hủy sửa
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingId ? 'Lưu cập nhật' : 'Gửi đánh giá'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-3">
          <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />
          <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-slate-500 py-4 text-center">
          Chưa có đánh giá nào cho sân này. Hãy là người đầu tiên nhận xét!
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {reviews.map((rev) => {
            const isMine = user && String(rev.userId?._id || rev.userId) === String(user._id);
            return (
              <article key={rev._id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">
                        {rev.userId?.name || 'Người dùng'}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= rev.rating
                                ? 'text-amber-500 fill-amber-500'
                                : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {new Date(rev.createdAt).toLocaleDateString('vi-VN')}
                    </p>
                  </div>

                  {isMine && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(rev)}
                        aria-label="Sửa đánh giá"
                        className="p-2 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(rev._id)}
                        aria-label="Xóa đánh giá"
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
