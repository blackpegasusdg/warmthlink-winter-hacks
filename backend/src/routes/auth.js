import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db.js';
import { sign, authenticate } from '../middleware/auth.js';
import { wrap } from '../middleware/error.js';
const r = Router();
const safe = ({ passwordHash, ...u }) => u;

const reg = z.object({ email: z.string().email(), password: z.string().min(8), fullName: z.string().min(2),
  phone: z.string().optional(), role: z.enum(['DONOR', 'VOLUNTEER']).default('DONOR') });

r.post('/register', wrap(async (req, res) => {
  const d = reg.parse(req.body); // ADMIN accounts can't be self-registered
  const user = await prisma.user.create({ data: {
    email: d.email.toLowerCase(), fullName: d.fullName, phone: d.phone, role: d.role,
    passwordHash: await bcrypt.hash(d.password, 10),
    ...(d.role === 'DONOR' ? { donor: { create: {} } } : { volunteer: { create: {} } }) } });
  res.status(201).json({ success: true, data: { token: sign(user), user: safe(user) } });
}));

r.post('/login', wrap(async (req, res) => {
  const { email, password } = z.object({ email: z.string().email(), password: z.string() }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ success: false, error: 'Wrong email or password' });
  res.json({ success: true, data: { token: sign(user), user: safe(user) } });
}));

r.get('/me', authenticate, wrap(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  res.json({ success: true, data: safe(user) });
}));
export default r;
