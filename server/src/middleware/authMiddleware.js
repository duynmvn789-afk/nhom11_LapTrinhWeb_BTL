import mongoose from 'mongoose';
import User from '../models/User.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { AppError, asyncHandler } from './errorHandler.js';

// Xác thực JWT qua header Authorization: Bearer <token>
export const attachUser = asyncHandler(async (req, _res, next) => {
  const authHeader = req.header('authorization');
  if (!authHeader) return next();

  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token) {
    req.authError = 'Định dạng token xác thực không hợp lệ (cần Bearer <token>)';
    return next();
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    req.authError =
      err.name === 'TokenExpiredError'
        ? 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại'
        : 'Token xác thực không hợp lệ';
    return next();
  }

  if (!payload?.sub || !mongoose.isValidObjectId(payload.sub)) {
    req.authError = 'Token xác thực không hợp lệ';
    return next();
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    req.authError = 'Tài khoản không còn tồn tại';
    return next();
  }

  req.user = user;
  next();
});

export function requireAuth(req, _res, next) {
  if (!req.user) {
    return next(new AppError(req.authError || 'Vui lòng đăng nhập để thực hiện thao tác này', 401));
  }
  next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError(req.authError || 'Vui lòng đăng nhập để thực hiện thao tác này', 401)
      );
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Bạn không có quyền thực hiện thao tác này', 403));
    }
    next();
  };
}
