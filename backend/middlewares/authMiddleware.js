const jwt = require('../utils/jwtCompat');
const { JWT_SECRET } = require('../config/auth');
const { readStore } = require('../data/store');

const sanitizeUserForRequest = (user) => {
  const { password, twoFactorSecret, ...safeUser } = user;
  return safeUser;
};

const getUserByToken = (token) => {
  const decoded = jwt.verify(token, JWT_SECRET);
  const store = readStore();
  const user = store.users.find((item) => item._id === decoded.id);

  return { decoded, user };
};

const protect = async (req, res, next) => {
  if (!req.headers.authorization?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token missing' });
  }

  try {
    const token = req.headers.authorization.split(' ')[1];
    const { decoded, user } = getUserByToken(token);

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is inactive' });
    }

    if (user.twoFactorEnabled && !decoded.twoFactorAuthenticated) {
      return res.status(401).json({
        message: 'Two-factor authentication required',
        requireTwoFactor: true,
      });
    }

    req.user = sanitizeUserForRequest(user);
    return next();
  } catch (error) {
    console.error('JWT Error:', error.message);
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const tempAuth = async (req, res, next) => {
  if (!req.headers.authorization?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token missing' });
  }

  try {
    const token = req.headers.authorization.split(' ')[1];
    const { user } = getUserByToken(token);

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'User account is inactive or not found' });
    }

    req.user = sanitizeUserForRequest(user);
    return next();
  } catch (error) {
    console.error('JWT Error:', error.message);
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const admin = (req, res, next) => {
  if (req.user?.isAdmin) {
    return next();
  }

  return res.status(401).json({ message: 'Not authorized as an admin' });
};

module.exports = { protect, tempAuth, admin };
