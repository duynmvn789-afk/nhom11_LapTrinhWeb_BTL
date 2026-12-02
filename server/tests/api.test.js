import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import Court from '../src/models/Court.js';
import Booking from '../src/models/Booking.js';
import Review from '../src/models/Review.js';
import { addDaysStr } from '../src/utils/time.js';
import { formatDateCompact } from '../src/utils/payment.js';

const TEST_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/sannhanh_test';

let server;
let baseUrl;
let owner;
let customer;
let customer2;

async function api(path, { method = 'GET', userId, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (userId) headers['x-user-id'] = String(userId);
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

before(async () => {
  await connectDB(TEST_URI);
  await Promise.all([
    Review.deleteMany({}),
    Booking.deleteMany({}),
    Court.deleteMany({}),
    User.deleteMany({}),
  ]);
  await Promise.all([
    User.syncIndexes(),
    Court.syncIndexes(),
    Booking.syncIndexes(),
    Review.syncIndexes(),
  ]);

  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('SânNhanh REST API — 4 thành viên & Review Focus', () => {
  let court1;
  let court2;
  let booking1;
  let review1;

  test('TV1: Đăng ký, đăng nhập, xem & cập nhật hồ sơ (CRUD user)', async () => {
    const regOwner = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Chủ Sân Test',
        email: 'owner@test.vn',
        password: 'password123',
        phone: '0911223344',
        role: 'owner',
      },
    });
    assert.equal(regOwner.status, 201);
    assert.equal(regOwner.data.user.password, undefined);
    owner = regOwner.data.user;

    const dup = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Trùng Email',
        email: 'owner@test.vn',
        password: 'password123',
        phone: '0911223344',
      },
    });
    assert.equal(dup.status, 409);

    const regCust = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Khách Một',
        email: 'cust1@test.vn',
        password: 'password123',
        phone: '0988776655',
        role: 'customer',
      },
    });
    assert.equal(regCust.status, 201);
    customer = regCust.data.user;

    const regCust2 = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Khách Hai',
        email: 'cust2@test.vn',
        password: 'password123',
        phone: '0977665544',
        role: 'customer',
      },
    });
    customer2 = regCust2.data.user;

    const badLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'cust1@test.vn', password: 'wrong' },
    });
    assert.equal(badLogin.status, 401);

    const okLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'cust1@test.vn', password: 'password123' },
    });
    assert.equal(okLogin.status, 200);
    assert.equal(okLogin.data.user._id, customer._id);

    const upd = await api('/api/users/me', {
      method: 'PUT',
      userId: customer._id,
      body: { name: 'Khách Một Đã Sửa' },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.user.name, 'Khách Một Đã Sửa');
  });

  test('TV2: Chủ sân CRUD sân, phân quyền chặn khách tạo sân', async () => {
    const forbidden = await api('/api/courts', {
      method: 'POST',
      userId: customer._id,
      body: {
        name: 'Sân Trái Phép',
        sportType: 'football',
        district: 'Cầu Giấy',
        address: 'Số 1',
        pricePerHour: 200000,
      },
    });
    assert.equal(forbidden.status, 403);

    const c1 = await api('/api/courts', {
      method: 'POST',
      userId: owner._id,
      body: {
        name: 'Sân Bóng Cầu Giấy A',
        sportType: 'football',
        district: 'Cầu Giấy',
        address: '10 Thành Thái',
        pricePerHour: 300000,
        openHour: 6,
        closeHour: 22,
      },
    });
    assert.equal(c1.status, 201);
    court1 = c1.data.court;

    const c2 = await api('/api/courts', {
      method: 'POST',
      userId: owner._id,
      body: {
        name: 'Sân Pickleball Thanh Xuân B',
        sportType: 'pickleball',
        district: 'Thanh Xuân',
        address: '20 Nguyễn Trãi',
        pricePerHour: 150000,
        openHour: 6,
        closeHour: 22,
      },
    });
    assert.equal(c2.status, 201);
    court2 = c2.data.court;

    const upd = await api(`/api/courts/${court1._id}`, {
      method: 'PUT',
      userId: owner._id,
      body: { pricePerHour: 320000 },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.court.pricePerHour, 320000);

    const patchStatus = await api(`/api/courts/${court2._id}/status`, {
      method: 'PATCH',
      userId: owner._id,
      body: { status: 'maintenance' },
    });
    assert.equal(patchStatus.status, 200);
    assert.equal(patchStatus.data.court.status, 'maintenance');

    // Khôi phục lại active cho các test sau
    await api(`/api/courts/${court2._id}/status`, {
      method: 'PATCH',
      userId: owner._id,
      body: { status: 'active' },
    });
  });

  test('TV3: Xem lịch trống, đặt sân, chặn đặt trùng giờ, rollback batch & chặn chủ sân tự đặt', async () => {
    const tomorrow = addDaysStr(1);

    // Chủ sân không được tự đặt sân của chính mình
    const selfBook = await api('/api/bookings', {
      method: 'POST',
      userId: owner._id,
      body: {
        items: [{ courtId: court1._id, date: tomorrow, startHour: 18, endHour: 19 }],
      },
    });
    assert.equal(selfBook.status, 403);

    // Không cho đặt giờ quá khứ
    const pastBook = await api('/api/bookings', {
      method: 'POST',
      userId: customer._id,
      body: {
        items: [{ courtId: court1._id, date: addDaysStr(-1), startHour: 18, endHour: 19 }],
      },
    });
    assert.equal(pastBook.status, 400);

    // Đặt khung 18-20 thành công -> trạng thái pending_payment kèm thông tin VietQR BIDV
    const okBook = await api('/api/bookings', {
      method: 'POST',
      userId: customer._id,
      body: {
        items: [{ courtId: court1._id, date: tomorrow, startHour: 18, endHour: 20, note: 'Đá tối' }],
      },
    });
    assert.equal(okBook.status, 201);
    assert.equal(okBook.data.totalAmount, 640000);
    booking1 = okBook.data.bookings[0];
    assert.equal(booking1.status, 'pending_payment');
    assert.equal(okBook.data.payment.bank.bankId, 'BIDV');
    assert.equal(okBook.data.payment.bank.accountNo, '4860801329');
    assert.equal(okBook.data.payment.bank.accountName, 'LE DUC DUY');
    assert.equal(
      okBook.data.payment.paymentContent,
      `datsan_san_bong_cau_giay_a_18:00_${formatDateCompact(tomorrow)}`
    );
    assert.ok(
      okBook.data.payment.qrUrl.startsWith(
        'https://img.vietqr.io/image/BIDV-4860801329-compact2.png?'
      )
    );
    assert.ok(okBook.data.payment.qrUrl.includes('amount=640000'));

    // Kiểm tra lịch trống phản ánh giờ 18 và 19 đã được giữ chỗ (booked)
    const avail = await api(`/api/bookings/availability?courtId=${court1._id}&date=${tomorrow}`);
    assert.equal(avail.status, 200);
    const slot18 = avail.data.slots.find((s) => s.startHour === 18);
    const slot19 = avail.data.slots.find((s) => s.startHour === 19);
    const slot20 = avail.data.slots.find((s) => s.startHour === 20);
    assert.equal(slot18.status, 'booked');
    assert.equal(slot19.status, 'booked');
    assert.equal(slot20.status, 'available');

    // Đặt trùng 19-21 (dính giờ 19) kèm 1 khung hợp lệ -> trả 409 và không tạo dở dang
    const conflictBatch = await api('/api/bookings', {
      method: 'POST',
      userId: customer2._id,
      body: {
        items: [
          { courtId: court2._id, date: tomorrow, startHour: 10, endHour: 11 },
          { courtId: court1._id, date: tomorrow, startHour: 19, endHour: 21 },
        ],
      },
    });
    assert.equal(conflictBatch.status, 409);

    // Xác minh khung 10-11 của court2 vẫn trống (không bị lưu dở dang)
    const avail2 = await api(`/api/bookings/availability?courtId=${court2._id}&date=${tomorrow}`);
    assert.equal(avail2.data.slots.find((s) => s.startHour === 10).status, 'available');

    // Đổi giờ booking1 từ 18-20 sang 20-21 -> cập nhật lại giá & nội dung chuyển khoản
    const reschedule = await api(`/api/bookings/${booking1._id}`, {
      method: 'PUT',
      userId: customer._id,
      body: { startHour: 20, endHour: 21, note: 'Đổi sang 20h' },
    });
    assert.equal(reschedule.status, 200);
    assert.equal(reschedule.data.booking.totalPrice, 320000);
    assert.equal(
      reschedule.data.booking.paymentContent,
      `datsan_san_bong_cau_giay_a_20:00_${formatDateCompact(tomorrow)}`
    );

    // Hủy đơn chờ thanh toán -> giải phóng khung 20-21 để người khác đặt lại được
    const cancel = await api(`/api/bookings/${booking1._id}/cancel`, {
      method: 'PATCH',
      userId: customer._id,
    });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.data.booking.status, 'cancelled');

    const rebook = await api('/api/bookings', {
      method: 'POST',
      userId: customer2._id,
      body: {
        items: [{ courtId: court1._id, date: tomorrow, startHour: 20, endHour: 21 }],
      },
    });
    assert.equal(rebook.status, 201);
    const rebookCode = rebook.data.payment.paymentCode;
    const rebookId = rebook.data.bookings[0]._id;

    // Trước khi thanh toán: doanh thu chủ sân phải bằng 0 (chỉ tăng pendingPaymentCount)
    const statsBeforePay = await api('/api/stats/owner?days=30', { userId: owner._id });
    assert.equal(statsBeforePay.data.summary.totalRevenue, 0);
    assert.equal(statsBeforePay.data.summary.pendingPaymentCount, 1);

    // Khách báo đã chuyển khoản -> awaiting_verification -> Chủ sân bấm duyệt thu tiền -> confirmed
    const markPaid = await api(`/api/bookings/payment/${rebookCode}/mark-paid`, {
      method: 'PATCH',
      userId: customer2._id,
    });
    assert.equal(markPaid.status, 200);
    assert.equal(markPaid.data.payment.status, 'awaiting_verification');

    const ownerApprove = await api(`/api/bookings/${rebookId}/confirm-payment`, {
      method: 'PATCH',
      userId: owner._id,
    });
    assert.equal(ownerApprove.status, 200);
    assert.equal(ownerApprove.data.booking.status, 'confirmed');
    assert.ok(ownerApprove.data.booking.paidAt);

    // Thử luồng xác nhận nhanh (Demo) và hủy phiên thanh toán
    const demoBook = await api('/api/bookings', {
      method: 'POST',
      userId: customer._id,
      body: {
        items: [{ courtId: court2._id, date: tomorrow, startHour: 11, endHour: 12 }],
      },
    });
    assert.equal(demoBook.status, 201);
    const cancelSession = await api(
      `/api/bookings/payment/${demoBook.data.payment.paymentCode}/cancel`,
      { method: 'PATCH', userId: customer._id }
    );
    assert.equal(cancelSession.status, 200);
    assert.equal(cancelSession.data.payment.status, 'cancelled');
  });

  test('TV4: Tìm kiếm, lọc, phân trang, CRUD đánh giá & thống kê doanh thu chủ sân', async () => {
    const filtered = await api('/api/courts?sport=pickleball&district=Thanh%20Xu%C3%A2n&page=1&limit=1');
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.data.length, 1);
    assert.equal(filtered.data.data[0]._id, court2._id);

    // Chủ sân không thể tự đánh giá sân mình
    const ownerRev = await api('/api/reviews', {
      method: 'POST',
      userId: owner._id,
      body: { courtId: court1._id, rating: 5, comment: 'Tự khen' },
    });
    assert.equal(ownerRev.status, 403);

    // Khách tạo, sửa, xóa đánh giá -> cập nhật averageRating trên Court
    const createRev = await api('/api/reviews', {
      method: 'POST',
      userId: customer._id,
      body: { courtId: court1._id, rating: 5, comment: 'Sân rất đẹp và sạch' },
    });
    assert.equal(createRev.status, 201);
    review1 = createRev.data.review;

    const afterCreate = await api(`/api/courts/${court1._id}`);
    assert.equal(afterCreate.data.court.averageRating, 5);
    assert.equal(afterCreate.data.court.reviewCount, 1);

    const updRev = await api(`/api/reviews/${review1._id}`, {
      method: 'PUT',
      userId: customer._id,
      body: { rating: 3, comment: 'Cập nhật lại đánh giá' },
    });
    assert.equal(updRev.status, 200);

    const afterUpd = await api(`/api/courts/${court1._id}`);
    assert.equal(afterUpd.data.court.averageRating, 3);

    // Thống kê doanh thu chủ sân phải bao gồm đơn confirmed tương lai của customer2 (320.000) và loại các đơn cancelled
    const stats = await api('/api/stats/owner?days=30', { userId: owner._id });
    assert.equal(stats.status, 200);
    assert.equal(stats.data.summary.totalRevenue, 320000);
    assert.equal(stats.data.summary.confirmedCount, 1);
    assert.equal(stats.data.summary.cancelledCount, 2);
    assert.equal(stats.data.summary.cancellationRate, 66.7);

    // Khách không xem được thống kê chủ sân
    const custStats = await api('/api/stats/owner', { userId: customer._id });
    assert.equal(custStats.status, 403);

    const delRev = await api(`/api/reviews/${review1._id}`, {
      method: 'DELETE',
      userId: customer._id,
    });
    assert.equal(delRev.status, 200);

    const afterDel = await api(`/api/courts/${court1._id}`);
    assert.equal(afterDel.data.court.reviewCount, 0);
  });

  test('Review Focus: Quy tắc xóa sân, xóa tài khoản & bảo toàn doanh thu lịch sử', async () => {
    // Không cho xóa court1 vì đang có đơn confirmed tương lai của customer2
    const blockedDelCourt = await api(`/api/courts/${court1._id}`, {
      method: 'DELETE',
      userId: owner._id,
    });
    assert.equal(blockedDelCourt.status, 409);

    // Không cho owner xóa tài khoản khi vẫn còn sân
    const blockedDelOwner = await api('/api/users/me', {
      method: 'DELETE',
      userId: owner._id,
    });
    assert.equal(blockedDelOwner.status, 409);

    // Owner hoàn thành đơn của customer2 trên court1 -> cho phép xóa court1 nhưng doanh thu vẫn còn
    const ownerBookings = await api('/api/bookings/owner', { userId: owner._id });
    const confirmedBooking = ownerBookings.data.data.find((b) => b.status === 'confirmed');
    const completeRes = await api(`/api/bookings/${confirmedBooking._id}/complete`, {
      method: 'PATCH',
      userId: owner._id,
    });
    assert.equal(completeRes.status, 200);

    const delCourt1 = await api(`/api/courts/${court1._id}`, {
      method: 'DELETE',
      userId: owner._id,
    });
    assert.equal(delCourt1.status, 200);

    // Doanh thu 320.000 từ đơn completed trên court1 đã xóa vẫn được giữ nguyên
    const statsAfterDel = await api('/api/stats/owner?days=30', { userId: owner._id });
    assert.equal(statsAfterDel.data.summary.totalRevenue, 320000);

    // Khách xóa tài khoản thành công & tự hủy đơn tương lai + tính lại rating
    await api('/api/reviews', {
      method: 'POST',
      userId: customer._id,
      body: { courtId: court2._id, rating: 4, comment: 'Đánh giá trước khi xóa acc' },
    });
    const delCustomer = await api('/api/users/me', {
      method: 'DELETE',
      userId: customer._id,
    });
    assert.equal(delCustomer.status, 200);

    const c2After = await api(`/api/courts/${court2._id}`);
    assert.equal(c2After.data.court.reviewCount, 0);

    // Chủ sân thứ 2 đặt sân của owner rồi xóa tài khoản -> đơn tương lai phải tự động hủy và giải phóng giờ
    const regOwner2 = await api('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Chủ Sân Hai',
        email: 'owner2@test.vn',
        password: 'password123',
        phone: '0966554433',
        role: 'owner',
      },
    });
    assert.equal(regOwner2.status, 201);
    const owner2 = regOwner2.data.user;
    const nextDay = addDaysStr(2);

    const owner2Book = await api('/api/bookings', {
      method: 'POST',
      userId: owner2._id,
      body: {
        items: [{ courtId: court2._id, date: nextDay, startHour: 15, endHour: 16 }],
      },
    });
    assert.equal(owner2Book.status, 201);

    const delOwner2 = await api('/api/users/me', {
      method: 'DELETE',
      userId: owner2._id,
    });
    assert.equal(delOwner2.status, 200);

    const availAfterOwner2Del = await api(
      `/api/bookings/availability?courtId=${court2._id}&date=${nextDay}`
    );
    assert.equal(
      availAfterOwner2Del.data.slots.find((s) => s.startHour === 15).status,
      'available'
    );
  });
});
