const bcrypt = require('bcryptjs');

const { readStore, writeStore, generateId } = require('../data/store');

const normalizeUsername = (username) => (username || '').trim().toLowerCase();

const sanitizeUser = (user) => ({
  _id: user._id,
  username: user.username,
  isAdmin: user.isAdmin,
  isActive: user.isActive,
  twoFactorEnabled: user.twoFactorEnabled,
  createdAt: user.createdAt,
});

const getUsers = async (req, res) => {
  try {
    const store = readStore();
    const users = store.users.map(sanitizeUser);
    return res.json(users);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const getUserById = async (req, res) => {
  try {
    const store = readStore();
    const user = store.users.find((item) => item._id === req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json(sanitizeUser(user));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const createUser = async (req, res) => {
  const username = (req.body?.username || '').trim();
  const password = req.body?.password || '';
  const isAdmin = Boolean(req.body?.isAdmin);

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
    const user = {
      _id: generateId(),
      username,
      password: hashedPassword,
      isAdmin,
      isActive: true,
      twoFactorEnabled: false,
      twoFactorSecret: null,
      backupCodes: [],
      createdAt: new Date().toISOString(),
    };

    store.users.push(user);
    writeStore(store);

    return res.status(201).json(sanitizeUser(user));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const updateUser = async (req, res) => {
  try {
    const store = readStore();
    const user = store.users.find((item) => item._id === req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (typeof req.body?.username === 'string' && req.body.username.trim()) {
      const nextUsername = req.body.username.trim();
      const usernameTaken = store.users.some(
        (item) =>
          item._id !== user._id &&
          normalizeUsername(item.username) === normalizeUsername(nextUsername),
      );

      if (usernameTaken) {
        return res.status(400).json({ message: 'Username already in use' });
      }

      user.username = nextUsername;
    }

    if (req.body?.password) {
      user.password = await bcrypt.hash(req.body.password, 10);
    }

    if (req.body?.isAdmin !== undefined) {
      user.isAdmin = Boolean(req.body.isAdmin);
    }

    if (req.body?.isActive !== undefined) {
      const nextActive = Boolean(req.body.isActive);
      if (user._id === req.user._id && !nextActive) {
        return res.status(400).json({ message: 'You cannot disable your own account' });
      }

      user.isActive = nextActive;
    }

    writeStore(store);
    return res.json(sanitizeUser(user));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const toggleUserStatus = async (req, res) => {
  try {
    const store = readStore();
    const user = store.users.find((item) => item._id === req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user._id === req.user._id) {
      return res.status(400).json({ message: 'You cannot disable your own account' });
    }

    user.isActive = !user.isActive;
    writeStore(store);

    return res.json(sanitizeUser(user));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  toggleUserStatus,
};
