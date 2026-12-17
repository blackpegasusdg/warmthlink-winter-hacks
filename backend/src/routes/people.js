import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { wrap } from '../middleware/error.js';

// Beneficiary and volunteer records are sensitive: admin only.
const page = (q) => ({ skip: ((q.page || 1) - 1) * (q.limit || 20), take: Number(q.limit || 20) });

export const beneficiaries = Router();
beneficiaries.use(authenticate, requireRole('ADMIN'));
const ben = z.object({ name: z.string().min(2), contact: z.string().optional(), location: z.string().min(2),
  householdSize: z.number().int().min(1), blanketsNeeded: z.number().int().min(1), priority: z.enum(['LOW', 'MEDIUM', 'HIGH']) });

beneficiaries.get('/', wrap(async (req, res) => {
  const { q, status, priority } = req.query;
  const where = { ...(status && { status }), ...(priority && { priority }), ...(q && { OR: [{ name: { contains: q } }, { location: { contains: q } }] }) };
  const [data, total] = await Promise.all([
    prisma.beneficiary.findMany({ where, orderBy: { requestedAt: 'desc' }, ...page(req.query) }), prisma.beneficiary.count({ where })]);
  res.json({ success: true, data, meta: { total } });
}));
beneficiaries.post('/', wrap(async (req, res) =>
  res.status(201).json({ success: true, data: await prisma.beneficiary.create({ data: ben.parse(req.body) }) })));
beneficiaries.put('/:id', wrap(async (req, res) => {
  const extra = z.object({ status: z.enum(['PENDING', 'FULFILLED', 'CLOSED']).optional() });
  const data = await prisma.beneficiary.update({ where: { id: +req.params.id }, data: ben.merge(extra).partial().parse(req.body) });
  res.json({ success: true, data });
}));
beneficiaries.delete('/:id', wrap(async (req, res) => {
  if (await prisma.delivery.count({ where: { beneficiaryId: +req.params.id } }))
    return res.status(409).json({ success: false, error: 'This household has deliveries. Close the request instead of deleting it.' });
  await prisma.beneficiary.delete({ where: { id: +req.params.id } });
  res.json({ success: true });
}));

export const volunteers = Router();
volunteers.use(authenticate, requireRole('ADMIN'));
const userSel = { select: { fullName: true, email: true, phone: true, isActive: true, createdAt: true } };

volunteers.get('/', wrap(async (req, res) => {
  const { q, active } = req.query;
  const where = { user: { ...(active && { isActive: active === 'true' }), ...(q && { OR: [{ fullName: { contains: q } }, { email: { contains: q } }] }) } };
  const [data, total] = await Promise.all([
    prisma.volunteerProfile.findMany({ where, include: { user: userSel, _count: { select: { deliveries: true } } }, orderBy: { id: 'desc' }, ...page(req.query) }),
    prisma.volunteerProfile.count({ where })]);
  res.json({ success: true, data, meta: { total } });
}));
volunteers.post('/', wrap(async (req, res) => {
  const d = z.object({ fullName: z.string().min(2), email: z.string().email(), tempPassword: z.string().min(8), phone: z.string().optional(),
    serviceArea: z.string().optional(), availability: z.string().optional(), skills: z.string().optional() }).parse(req.body);
  const { fullName, email, tempPassword, phone, ...profile } = d;
  const user = await prisma.user.create({ data: { fullName, phone, email: email.toLowerCase(), role: 'VOLUNTEER',
    passwordHash: await bcrypt.hash(tempPassword, 10), volunteer: { create: profile } }, include: { volunteer: true } });
  res.status(201).json({ success: true, data: { id: user.volunteer.id, email: user.email } });
}));
volunteers.put('/:id', wrap(async (req, res) => {
  const d = z.object({ isActive: z.boolean(), fullName: z.string(), phone: z.string(), serviceArea: z.string(), availability: z.string(), skills: z.string() }).partial().parse(req.body);
  const { isActive, fullName, phone, ...profile } = d;
  const vp = await prisma.volunteerProfile.update({ where: { id: +req.params.id }, data: { ...profile,
    user: { update: { ...(isActive !== undefined && { isActive }), ...(fullName && { fullName }), ...(phone !== undefined && { phone }) } } } });
  res.json({ success: true, data: vp });
}));
// Volunteers with delivery history are deactivated, never erased.
volunteers.delete('/:id', wrap(async (req, res) => {
  const vp = await prisma.volunteerProfile.update({ where: { id: +req.params.id }, data: { user: { update: { isActive: false } } } });
  res.json({ success: true, data: vp });
}));
