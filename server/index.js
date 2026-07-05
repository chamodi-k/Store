import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { categories, products, testimonials, gallery, orders } from './mockData.js';

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

let productStore = [...products];
let orderStore = [...orders];

const connectToMongo = async () => {
  if (!process.env.MONGODB_URI) {
    console.log('MongoDB URI not set, using in-memory store for demo mode.');
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('MongoDB connection failed, using in-memory store.', error.message);
  }
};

connectToMongo();

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'RiderForge API is running' });
});

app.get('/api/categories', (_req, res) => {
  res.json(categories);
});

app.get('/api/products', (req, res) => {
  const { search, category, brand, model, priceMax, sort } = req.query;
  let result = [...productStore];

  if (search) {
    const term = search.toLowerCase();
    result = result.filter((product) =>
      [product.name, product.description, product.category, product.brand, ...(product.compatibleModels || [])]
        .join(' ')
        .toLowerCase()
        .includes(term)
    );
  }

  if (category) result = result.filter((product) => product.category === category);
  if (brand) result = result.filter((product) => product.brand === brand);
  if (model) result = result.filter((product) => product.compatibleModels.includes(model));
  if (priceMax) result = result.filter((product) => Number(product.price) <= Number(priceMax));

  if (sort === 'price-low') result.sort((a, b) => a.price - b.price);
  if (sort === 'price-high') result.sort((a, b) => b.price - a.price);
  if (sort === 'newest') result.sort((a, b) => b.createdAt - a.createdAt);
  if (sort === 'popular') result.sort((a, b) => b.popularity - a.popularity);

  res.json(result);
});

app.get('/api/products/:id', (req, res) => {
  const product = productStore.find((item) => item.id === req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json(product);
});

app.get('/api/testimonials', (_req, res) => {
  res.json(testimonials);
});

app.get('/api/gallery', (_req, res) => {
  res.json(gallery);
});

app.get('/api/orders', (_req, res) => {
  res.json(orderStore);
});

app.post('/api/orders', (req, res) => {
  const order = {
    id: `ORD-${Date.now()}`,
    ...req.body,
    status: 'Pending',
    createdAt: Date.now(),
  };
  orderStore.unshift(order);
  res.status(201).json(order);
});

app.post('/api/admin/products', (req, res) => {
  const newProduct = {
    id: `prod-${Date.now()}`,
    ...req.body,
    images: req.body.images || [
      'https://images.unsplash.com/photo-1511994298241-608e28f14fde?auto=format&fit=crop&w=900&q=80',
    ],
    popularity: 1,
    createdAt: Date.now(),
  };
  productStore.unshift(newProduct);
  res.status(201).json(newProduct);
});

app.put('/api/admin/products/:id', (req, res) => {
  productStore = productStore.map((product) => (product.id === req.params.id ? { ...product, ...req.body } : product));
  const updated = productStore.find((product) => product.id === req.params.id);
  res.json(updated);
});

app.delete('/api/admin/products/:id', (req, res) => {
  productStore = productStore.filter((product) => product.id !== req.params.id);
  res.json({ success: true });
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
