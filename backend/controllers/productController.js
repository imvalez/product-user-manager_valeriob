const { readStore, writeStore, generateId } = require('../data/store');

const parsePositivePrice = (value) => {
  const price = Number(value);
  if (!Number.isFinite(price) || price <= 0) {
    return null;
  }

  return price;
};

const getProducts = async (req, res) => {
  try {
    const store = readStore();
    const products = [...store.products].sort(
      (left, right) => new Date(right.createdAt) - new Date(left.createdAt),
    );

    return res.json(products);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const getProductById = async (req, res) => {
  try {
    const store = readStore();
    const product = store.products.find((item) => item._id === req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    return res.json(product);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const createProduct = async (req, res) => {
  const name = (req.body?.name || '').trim();
  const description = (req.body?.description || '').trim();
  const price = parsePositivePrice(req.body?.price);

  if (!req.user) {
    return res.status(401).json({ message: 'User not authenticated' });
  }

  if (!name || !description || price === null) {
    return res.status(400).json({ message: 'Invalid product data' });
  }

  try {
    const store = readStore();
    const now = new Date().toISOString();

    const product = {
      _id: generateId(),
      name,
      description,
      price,
      isAvailable: true,
      createdBy: req.user._id,
      createdAt: now,
      updatedAt: now,
    };

    store.products.push(product);
    writeStore(store);

    return res.status(201).json(product);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const updateProduct = async (req, res) => {
  try {
    const store = readStore();
    const product = store.products.find((item) => item._id === req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      product.name = req.body.name.trim();
    }

    if (typeof req.body?.description === 'string' && req.body.description.trim()) {
      product.description = req.body.description.trim();
    }

    if (req.body?.price !== undefined) {
      const nextPrice = parsePositivePrice(req.body.price);
      if (nextPrice === null) {
        return res.status(400).json({ message: 'Price must be greater than zero' });
      }

      product.price = nextPrice;
    }

    if (req.body?.isAvailable !== undefined) {
      product.isAvailable = Boolean(req.body.isAvailable);
    }

    product.updatedAt = new Date().toISOString();
    writeStore(store);

    return res.json(product);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const toggleProductAvailability = async (req, res) => {
  try {
    const store = readStore();
    const product = store.products.find((item) => item._id === req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    product.isAvailable = !product.isAvailable;
    product.updatedAt = new Date().toISOString();
    writeStore(store);

    return res.json(product);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  toggleProductAvailability,
};
