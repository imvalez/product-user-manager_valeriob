const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');

const jwt = require('../utils/jwtCompat');
const { JWT_SECRET, TWO_FACTOR_APP_NAME } = require('../config/auth');
const { readStore, writeStore, generateId } = require('../data/store');

const normalizeUsername = (username) => (username || '').trim().toLowerCase();

const sanitizeUser = (user) => ({
  _id: user._id,
  username: user.username,
  isAdmin: user.isAdmin,
  isActive: user.isActive,
  twoFactorEnabled: user.twoFactorEnabled,
});

const findUserById = (users, id) => users.find((user) => user._id === id);

const generateToken = (id, twoFactorAuthenticated = false) =>
  jwt.sign({ id, twoFactorAuthenticated }, JWT_SECRET, { expiresIn: '30d' });

const registerUser = async (req, res) => {
  const username = (req.body?.username || '').trim();
  const password = req.body?.password || '';

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  try {
    const store = readStore();
    const userExists = store.users.some(
      (user) => normalizeUsername(user.username) === normalizeUsername(username),
    );

    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const isFirstUser = store.users.length === 0;

    const user = {
      _id: generateId(),
      username,
      password: hashedPassword,
      isAdmin: isFirstUser,
      isActive: true,
      twoFactorEnabled: false,
      twoFactorSecret: null,
      backupCodes: [],
      createdAt: new Date().toISOString(),
    };

    store.users.push(user);
    writeStore(store);

    return res.status(201).json({
      ...sanitizeUser(user),
      token: generateToken(user._id, false),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const loginUser = async (req, res) => {
  const username = (req.body?.username || '').trim();
  const password = req.body?.password || '';

  try {
    const store = readStore();
    const user = store.users.find(
      (item) => normalizeUsername(item.username) === normalizeUsername(username),
    );

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is inactive' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (user.twoFactorEnabled) {
      return res.json({
        _id: user._id,
        username: user.username,
        requireTwoFactor: true,
        tempToken: generateToken(user._id, false),
      });
    }

    return res.json({
      ...sanitizeUser(user),
      token: generateToken(user._id, true),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const verifyTwoFactor = async (req, res) => {
  const token = (req.body?.token || '').trim();

  if (!token) {
    return res.status(400).json({ message: 'Authentication code is required' });
  }

  try {
    const store = readStore();
    const user = findUserById(store.users, req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const verified = user.twoFactorSecret
      ? speakeasy.totp.verify({
          secret: user.twoFactorSecret,
          encoding: 'base32',
          token,
          window: 1,
        })
      : false;

    const backupCode = user.backupCodes.find((code) => code.code === token && !code.used);

    if (!verified && !backupCode) {
      return res.status(401).json({ message: 'Invalid authentication code' });
    }

    if (backupCode) {
      backupCode.used = true;
      writeStore(store);
    }

    return res.json({
      ...sanitizeUser(user),
      token: generateToken(user._id, true),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const setupTwoFactor = async (req, res) => {
  try {
    const store = readStore();
    const user = findUserById(store.users, req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const secret = speakeasy.generateSecret({
      length: 20,
      name: `${TWO_FACTOR_APP_NAME}:${user.username}`,
    });

    const backupCodes = [];
    for (let index = 0; index < 6; index += 1) {
      backupCodes.push({
        code: crypto.randomBytes(4).toString('hex'),
        used: false,
      });
    }

    user.twoFactorSecret = secret.base32;
    user.backupCodes = backupCodes;

    writeStore(store);

    const qrCode = await QRCode.toDataURL(secret.otpauth_url);

    return res.json({
      secret: secret.base32,
      qrCode,
      backupCodes: backupCodes.map((item) => item.code),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const enableTwoFactor = async (req, res) => {
  const token = (req.body?.token || '').trim();

  if (!token) {
    return res.status(400).json({ message: 'Verification code is required' });
  }

  try {
    const store = readStore();
    const user = findUserById(store.users, req.user._id);

    if (!user || !user.twoFactorSecret) {
      return res.status(400).json({ message: 'Two-factor setup not initialized' });
    }

    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token,
      window: 1,
    });

    if (!verified) {
      return res.status(400).json({ message: 'Invalid verification code' });
    }

    user.twoFactorEnabled = true;
    writeStore(store);

    return res.json({
      message: 'Two-factor authentication enabled successfully',
      twoFactorEnabled: true,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const disableTwoFactor = async (req, res) => {
  const token = (req.body?.token || '').trim();

  if (!token) {
    return res.status(400).json({ message: 'Verification code is required' });
  }

  try {
    const store = readStore();
    const user = findUserById(store.users, req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.twoFactorEnabled) {
      return res.status(400).json({ message: 'Two-factor authentication is not enabled' });
    }

    const verified = user.twoFactorSecret
      ? speakeasy.totp.verify({
          secret: user.twoFactorSecret,
          encoding: 'base32',
          token,
          window: 1,
        })
      : false;

    const backupCode = user.backupCodes.find((code) => code.code === token && !code.used);

    if (!verified && !backupCode) {
      return res.status(400).json({ message: 'Invalid verification code' });
    }

    if (backupCode) {
      backupCode.used = true;
    }

    user.twoFactorEnabled = false;
    user.twoFactorSecret = null;
    user.backupCodes = [];
    writeStore(store);

    return res.json({
      message: 'Two-factor authentication disabled successfully',
      twoFactorEnabled: false,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const getUserProfile = async (req, res) => {
  try {
    const store = readStore();
    const user = findUserById(store.users, req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json(sanitizeUser(user));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
  verifyTwoFactor,
};
