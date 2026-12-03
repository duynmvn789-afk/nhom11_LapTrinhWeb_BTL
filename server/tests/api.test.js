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
let ownerToken;
let customer;
let customerToken;
let customer2;
let customer2Token;

async function api(path, { method = 'GET', token, headers: extraHeaders = {}, body } = {}) {
  const headers = { 'Content-Type': 'application/json', ...extraHeaders };
  if (token) headers.Authorization = `Bearer ${token}`;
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

describe('SânNhanh REST API — 4 thành viên, VietQR & Bảo mật (JWT + bcrypt + RBAC)', () => {
  let court1;
  let court2;
  let booking1;
  let review1;

  test('TV1 + Nâng cao: bcrypt hash, cấp JWT, chặn token giả/x-user-id, đổi mật khẩu cần mật khẩu cũ', async () => {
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
    assert.ok(typeof regOwner.data.token === 'string' && regOwner.data.token.split('.').length === 3);
    owner = regOwner.data.user;
    ownerToken = regOwner.data.token;

    // Xác minh mật khẩu trong MongoDB đã băm bằng bcrypt (không phải plain text)
    const rawOwner = await User.findById(owner._id).select('+password');
    assert.notEqual(rawOwner.password, 'password123');
    assert.match(rawOwner.password, /^\$2[aby]\$/);

    // Chặn header x-user-id cũ (không còn đường vòng xác thực)
    const legacyBypass = await api('/api/users/me', {
      headers: { 'x-user-id': owner._id },
    });
    assert.equal(legacyBypass.status, 401);

    // Chặn JWT sai chữ ký / giả mạo
    const tampered = await api('/api/users/me', {
      token: `${ownerToken}tampered`,
    });
    assert.equal(tampered.status, 401);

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
    customerToken = regCust.data.token;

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
    customer2Token = regCust2.data.token;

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
    assert.ok(okLogin.data.token);

    // Đổi mật khẩu sai currentPassword -> 401
    const badPwdChange = await api('/api/users/me', {
      method: 'PUT',
      token: customerToken,
      body: { currentPassword: 'wrongpassword', password: 'newpassword123' },
    });
    assert.equal(badPwdChange.status, 401);

    // Đổi tên + mật khẩu đúng currentPassword -> 200 và đăng nhập được bằng mật khẩu mới
    const upd = await api('/api/users/me', {
      method: 'PUT',
      token: customerToken,
      body: {
        name: 'Khách Một Đã Sửa',
        currentPassword: 'password123',
        password: 'newpassword123',
      },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.user.name, 'Khách Một Đã Sửa');

    const loginNewPwd = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'cust1@test.vn', password: 'newpassword123' },
    });
    assert.equal(loginNewPwd.status, 200);
    customerToken = loginNewPwd.data.token;
  });

  test('TV2: Chủ sân CRUD sân, phân quyền RBAC chặn khách tạo sân & xem đơn chủ sân', async () => {
    const forbidden = await api('/api/courts', {
      method: 'POST',
      token: customerToken,
      body: {
        name: 'Sân Trái Phép',
        sportType: 'football',
        district: 'Cầu Giấy',
        address: 'Số 1',
        pricePerHour: 200000,
      },
    });
    assert.equal(forbidden.status, 403);

    const forbiddenOwnerBookings = await api('/api/bookings/owner', {
      token: customerToken,
    });
    assert.equal(forbiddenOwnerBookings.status, 403);

    const c1 = await api('/api/courts', {
      method: 'POST',
      token: ownerToken,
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
      token: ownerToken,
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
      token: ownerToken,
      body: { pricePerHour: 320000 },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.court.pricePerHour, 320000);

    const patchStatus = await api(`/api/courts/${court2._id}/status`, {
      method: 'PATCH',
      token: ownerToken,
      body: { status: 'maintenance' },
    });
    assert.equal(patchStatus.status, 200);
    assert.equal(patchStatus.data.court.status, 'maintenance');

    await api(`/api/courts/${court2._id}/status`, {
      method: 'PATCH',
      token: ownerToken,
      body: { status: 'active' },
    });
  });

  test('TV3: Lịch trống, đặt sân VietQR, chặn trùng giờ, rollback batch & duyệt thanh toán', async () => {
    const tomorrow = addDaysStr(1);

    const selfBook = await api('/api/bookings', {
      method: 'POST',
      token: ownerToken,
      body: {
        items: [{ courtId: court1._id, date: tomorrow, startHour: 18, endHour: 19 }],
      },
    });
    assert.equal(selfBook.status, 403);

    const pastBook = await api('/api/bookings', {
      method: 'POST',
      token: customerToken,
      body: {
        items: [{ courtId: court1._id, date: addDaysStr(-1), startHour: 18, endHour: 19 }],
      },
    });
    assert.equal(pastBook.status, 400);

    const okBook = await api('/api/bookings', {
      method: 'POST',
      token: customerToken,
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
      `san_bong_cau_giay_a_18:00_${formatDateCompact(tomorrow)}`
    );
    assert.ok(
      okBook.data.payment.qrUrl.startsWith(
        'https://img.vietqr.io/image/BIDV-4860801329-compact2.png?'
      )
    );
    assert.ok(okBook.data.payment.qrUrl.includes('amount=640000'));

    const avail = await api(`/api/bookings/availability?courtId=${court1._id}&date=${tomorrow}`);
    assert.equal(avail.status, 200);
    assert.equal(avail.data.slots.find((s) => s.startHour === 18).status, 'booked');
    assert.equal(avail.data.slots.find((s) => s.startHour === 19).status, 'booked');
    assert.equal(avail.data.slots.find((s) => s.startHour === 20).status, 'available');

    const conflictBatch = await api('/api/bookings', {
      method: 'POST',
      token: customer2Token,
      body: {
        items: [
          { courtId: court2._id, date: tomorrow, startHour: 10, endHour: 11 },
          { courtId: court1._id, date: tomorrow, startHour: 19, endHour: 21 },
        ],
      },
    });
    assert.equal(conflictBatch.status, 409);

    const avail2 = await api(`/api/bookings/availability?courtId=${court2._id}&date=${tomorrow}`);
    assert.equal(avail2.data.slots.find((s) => s.startHour === 10).status, 'available');

    const reschedule = await api(`/api/bookings/${booking1._id}`, {
      method: 'PUT',
      token: customerToken,
      body: { startHour: 20, endHour: 21, note: 'Đổi sang 20h' },
    });
    assert.equal(reschedule.status, 200);
    assert.equal(reschedule.data.booking.totalPrice, 320000);
    assert.equal(
      reschedule.data.booking.paymentContent,
      `san_bong_cau_giay_a_20:00_${formatDateCompact(tomorrow)}`
    );

    const cancel = await api(`/api/bookings/${booking1._id}/cancel`, {
      method: 'PATCH',
      token: customerToken,
    });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.data.booking.status, 'cancelled');

    const rebook = await api('/api/bookings', {
      method: 'POST',
      token: customer2Token,
      body: {
        items: [{ courtId: court1._id, date: tomorrow, startHour: 20, endHour: 21 }],
      },
    });
    assert.equal(rebook.status, 201);
    const rebookCode = rebook.data.payment.paymentCode;
    const rebookId = rebook.data.bookings[0]._id;

    // Khách không được gọi API duyệt thu tiền của chủ sân (RBAC 403)
    const custApproveForbidden = await api(`/api/bookings/${rebookId}/confirm-payment`, {
      method: 'PATCH',
      token: customer2Token,
    });
    assert.equal(custApproveForbidden.status, 403);

    const statsBeforePay = await api('/api/stats/owner?days=30', { token: ownerToken });
    assert.equal(statsBeforePay.data.summary.totalRevenue, 0);
    assert.equal(statsBeforePay.data.summary.pendingPaymentCount, 1);

    const markPaid = await api(`/api/bookings/payment/${rebookCode}/mark-paid`, {
      method: 'PATCH',
      token: customer2Token,
    });
    assert.equal(markPaid.status, 200);
    assert.equal(markPaid.data.payment.status, 'awaiting_verification');

    const ownerApprove = await api(`/api/bookings/${rebookId}/confirm-payment`, {
      method: 'PATCH',
      token: ownerToken,
    });
    assert.equal(ownerApprove.status, 200);
    assert.equal(ownerApprove.data.booking.status, 'confirmed');
    assert.ok(ownerApprove.data.booking.paidAt);

    const demoBook = await api('/api/bookings', {
      method: 'POST',
      token: customerToken,
      body: {
        items: [{ courtId: court2._id, date: tomorrow, startHour: 11, endHour: 12 }],
      },
    });
    assert.equal(demoBook.status, 201);
    const cancelSession = await api(
      `/api/bookings/payment/${demoBook.data.payment.paymentCode}/cancel`,
      { method: 'PATCH', token: customerToken }
    );
    assert.equal(cancelSession.status, 200);
    assert.equal(cancelSession.data.payment.status, 'cancelled');
  });

  test('TV4: Tìm kiếm, lọc, phân trang, CRUD đánh giá & thống kê doanh thu chủ sân', async () => {
    const filtered = await api('/api/courts?sport=pickleball&district=Thanh%20Xu%C3%A2n&page=1&limit=1');
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.data.length, 1);
    assert.equal(filtered.data.data[0]._id, court2._id);

    const ownerRev = await api('/api/reviews', {
      method: 'POST',
      token: ownerToken,
      body: { courtId: court1._id, rating: 5, comment: 'Tự khen' },
    });
    assert.equal(ownerRev.status, 403);

    const createRev = await api('/api/reviews', {
      method: 'POST',
      token: customerToken,
      body: { courtId: court1._id, rating: 5, comment: 'Sân rất đẹp và sạch' },
    });
    assert.equal(createRev.status, 201);
    review1 = createRev.data.review;

    const afterCreate = await api(`/api/courts/${court1._id}`);
    assert.equal(afterCreate.data.court.averageRating, 5);
    assert.equal(afterCreate.data.court.reviewCount, 1);

    const updRev = await api(`/api/reviews/${review1._id}`, {
      method: 'PUT',
      token: customerToken,
      body: { rating: 3, comment: 'Cập nhật lại đánh giá' },
    });
    assert.equal(updRev.status, 200);

    const afterUpd = await api(`/api/courts/${court1._id}`);
    assert.equal(afterUpd.data.court.averageRating, 3);

    const stats = await api('/api/stats/owner?days=30', { token: ownerToken });
    assert.equal(stats.status, 200);
    assert.equal(stats.data.summary.totalRevenue, 320000);
    assert.equal(stats.data.summary.confirmedCount, 1);
    assert.equal(stats.data.summary.cancelledCount, 2);
    assert.equal(stats.data.summary.cancellationRate, 66.7);

    const custStats = await api('/api/stats/owner', { token: customerToken });
    assert.equal(custStats.status, 403);

    const delRev = await api(`/api/reviews/${review1._id}`, {
      method: 'DELETE',
      token: customerToken,
    });
    assert.equal(delRev.status, 200);

    const afterDel = await api(`/api/courts/${court1._id}`);
    assert.equal(afterDel.data.court.reviewCount, 0);
  });

  test('Review Focus: Quy tắc xóa sân, xóa tài khoản & bảo toàn doanh thu lịch sử', async () => {
    const blockedDelCourt = await api(`/api/courts/${court1._id}`, {
      method: 'DELETE',
      token: ownerToken,
    });
    assert.equal(blockedDelCourt.status, 409);

    const blockedDelOwner = await api('/api/users/me', {
      method: 'DELETE',
      token: ownerToken,
    });
    assert.equal(blockedDelOwner.status, 409);

    const ownerBookings = await api('/api/bookings/owner', { token: ownerToken });
    const confirmedBooking = ownerBookings.data.data.find((b) => b.status === 'confirmed');
    const completeRes = await api(`/api/bookings/${confirmedBooking._id}/complete`, {
      method: 'PATCH',
      token: ownerToken,
    });
    assert.equal(completeRes.status, 200);

    const delCourt1 = await api(`/api/courts/${court1._id}`, {
      method: 'DELETE',
      token: ownerToken,
    });
    assert.equal(delCourt1.status, 200);

    const statsAfterDel = await api('/api/stats/owner?days=30', { token: ownerToken });
    assert.equal(statsAfterDel.data.summary.totalRevenue, 320000);

    await api('/api/reviews', {
      method: 'POST',
      token: customerToken,
      body: { courtId: court2._id, rating: 4, comment: 'Đánh giá trước khi xóa acc' },
    });
    const delCustomer = await api('/api/users/me', {
      method: 'DELETE',
      token: customerToken,
    });
    assert.equal(delCustomer.status, 200);

    // Token của tài khoản đã xóa phải bị từ chối (401)
    const deletedTokenCheck = await api('/api/users/me', { token: customerToken });
    assert.equal(deletedTokenCheck.status, 401);

    const c2After = await api(`/api/courts/${court2._id}`);
    assert.equal(c2After.data.court.reviewCount, 0);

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
    const owner2Token = regOwner2.data.token;
    const nextDay = addDaysStr(2);

    const owner2Book = await api('/api/bookings', {
      method: 'POST',
      token: owner2Token,
      body: {
        items: [{ courtId: court2._id, date: nextDay, startHour: 15, endHour: 16 }],
      },
    });
    assert.equal(owner2Book.status, 201);

    const delOwner2 = await api('/api/users/me', {
      method: 'DELETE',
      token: owner2Token,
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
