import User from '../models/User.js';
import { signAccessToken } from '../utils/jwt.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role } = req.body;

  if (!name || !email || !password || !phone) {
    throw new AppError('Vui lòng điền đầy đủ họ tên, email, mật khẩu và số điện thoại', 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('Email này đã được đăng ký', 409);
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    phone,
    role: role === 'owner' ? 'owner' : 'customer',
  });

  const token = signAccessToken(user);

  res.status(201).json({
    message: 'Đăng ký tài khoản thành công',
    token,
    user: user.toPublicJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Vui lòng nhập email và mật khẩu', 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Email hoặc mật khẩu không chính xác', 401);
  }

  const token = signAccessToken(user);

  res.status(200).json({
    message: 'Đăng nhập thành công',
    token,
    user: user.toPublicJSON(),
  });
});
