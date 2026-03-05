const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');

const DATA_DIR = __dirname;
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const STORE_EXAMPLE_FILE = path.join(DATA_DIR, 'store.example.json');

const DEFAULT_STORE = {
  users: [],
  products: [],
};

const ensureStoreFile = () => {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(STORE_FILE)) {
    return;
  }

  if (fs.existsSync(STORE_EXAMPLE_FILE)) {
    fs.copyFileSync(STORE_EXAMPLE_FILE, STORE_FILE);
    return;
  }

  fs.writeFileSync(STORE_FILE, JSON.stringify(DEFAULT_STORE, null, 2));
};

const readStore = () => {
  ensureStoreFile();

  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed.users) || !Array.isArray(parsed.products)) {
      throw new Error('Invalid store shape');
    }

    return parsed;
  } catch {
    fs.writeFileSync(STORE_FILE, JSON.stringify(DEFAULT_STORE, null, 2));
    return { ...DEFAULT_STORE };
  }
};

const writeStore = (store) => {
  ensureStoreFile();
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2));
};

const generateId = () => randomUUID();

module.exports = {
  readStore,
  writeStore,
  generateId,
};
