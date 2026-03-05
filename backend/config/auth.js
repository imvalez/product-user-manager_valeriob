const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';
const TWO_FACTOR_APP_NAME = process.env.TWO_FACTOR_APP_NAME || 'Product User Manager';

if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET is required in production');
}

if (!process.env.JWT_SECRET && process.env.NODE_ENV !== 'production') {
  console.warn('JWT_SECRET not set: using development fallback secret');
}

module.exports = {
  JWT_SECRET,
  TWO_FACTOR_APP_NAME
};
