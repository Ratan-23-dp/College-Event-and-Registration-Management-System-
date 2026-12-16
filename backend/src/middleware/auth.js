const jwt = require('jsonwebtoken');
const { User } = require('../models/User');
const { AppError } = require('../utils/AppError');

const AUTH_COOKIE_NAME = 'college_event_token';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set to a random value at least 32 characters long.');
  }
  return secret;
}

function getToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  const cookie = (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${AUTH_COOKIE_NAME}=`));
  return cookie ? cookie.slice(AUTH_COOKIE_NAME.length + 1) : '';
}

function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/api',
  });
}

function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/api',
  });
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
      tokenVersion: user.tokenVersion || 0,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

async function authenticate(req, _res, next) {
  try {
    const token = getToken(req);
    if (!token) {
      return next(new AppError('Authentication token is required', 401, 'UNAUTHORIZED'));
    }

    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (!user) {
      return next(new AppError('User account no longer exists', 401, 'UNAUTHORIZED'));
    }
    if (!user.isActive) {
      return next(new AppError('This account is inactive. Contact an administrator.', 403, 'ACCOUNT_INACTIVE'));
    }
    if (payload.tokenVersion !== user.tokenVersion) {
      return next(new AppError('This session has ended. Please sign in again.', 401, 'SESSION_REVOKED'));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const token = getToken(req);
    if (!token) {
      return next();
    }
    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.sub).select('+tokenVersion');
    if (
      user &&
      user.isActive &&
      payload.tokenVersion === user.tokenVersion
    ) {
      req.user = user;
    }
    return next();
  } catch (_err) {
    return next();
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Required role: ${allowedRoles.join(' or ')}`,
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}

module.exports = {
  getJwtSecret,
  setAuthCookie,
  clearAuthCookie,
  signToken,
  authenticate,
  optionalAuth,
  authorizeRoles,
};
