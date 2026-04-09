import AppError from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/tokenUtils.js';
import User from '../models/User.js';

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    const user = await User.findById(decoded.userId);
    if (!user || user.isDeleted) {
      throw new AppError('Account not found', 401, 'UNAUTHENTICATED');
    }
    if (!user.isActive) {
      throw new AppError('Account suspended', 403, 'FORBIDDEN');
    }

    req.user = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    };

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token', 401, 'UNAUTHENTICATED'));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token expired', 401, 'UNAUTHENTICATED'));
    }
    next(error);
  }
};

export default auth;
