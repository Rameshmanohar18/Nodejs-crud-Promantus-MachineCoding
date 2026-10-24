import express from 'express';
import { requireAuth, validateEmployee } from './middleware.js';

export function createEmployeeRouter(Employee, { jwtSecret = process.env.JWT_ACCESS_SECRET } = {}) {
  const router = express.Router();
  const auth = requireAuth(jwtSecret);
  router.post('/', auth, async (req, res, next) => {
    try {
      const errors = validateEmployee(req.body);
      if (errors.length) return res.status(400).json({ error: { code: 'VALIDATION', details: errors } });
      const employee = await Employee.create({ name: req.body.name.trim(), email: req.body.email.toLowerCase(), department: req.body.department.trim() });
      res.status(201).json({ data: employee });
    } catch (error) { next(error); }
  });
  router.get('/', async (req, res, next) => {
    try {
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
      const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
      const filter = { deletedAt: null };
      if (req.query.department) filter.department = req.query.department;
      if (req.query.search) filter.$or = ['name', 'email'].map((field) => ({ [field]: { $regex: escapeRegex(req.query.search), $options: 'i' } }));
      const [items, total] = await Promise.all([
        Employee.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
        Employee.countDocuments(filter),
      ]);
      res.json({ data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    } catch (error) { next(error); }
  });
  router.get('/:id', async (req, res, next) => {
    try { const item = await Employee.findOne({ _id: req.params.id, deletedAt: null }); return item ? res.json({ data: item }) : res.status(404).json({ error: { code: 'NOT_FOUND' } }); }
    catch (error) { next(error); }
  });
  router.patch('/:id', auth, async (req, res, next) => {
    try {
      const errors = validateEmployee({ name: req.body.name ?? 'Valid Name', email: req.body.email ?? 'valid@example.com', department: req.body.department ?? 'Valid' });
      if (errors.length) return res.status(400).json({ error: { code: 'VALIDATION', details: errors } });
      const update = Object.fromEntries(['name', 'email', 'department'].filter((key) => key in req.body).map((key) => [key, key === 'email' ? req.body[key].toLowerCase() : req.body[key].trim()]));
      const item = await Employee.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, { $set: update }, { new: true, runValidators: true });
      return item ? res.json({ data: item }) : res.status(404).json({ error: { code: 'NOT_FOUND' } });
    } catch (error) { next(error); }
  });
  router.delete('/:id', auth, async (req, res, next) => {
    try {
      const item = await Employee.findOneAndUpdate({ _id: req.params.id, deletedAt: null }, { $set: { deletedAt: new Date() } }, { new: true });
      return item ? res.status(204).end() : res.status(404).json({ error: { code: 'NOT_FOUND' } });
    } catch (error) { next(error); }
  });
  return router;
}

function escapeRegex(value) { return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
