import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { authenticate } from '../middleware/auth.js';
import { wrap } from '../middleware/error.js';
import { donationIn } from '../services/stock.js';
const r = Router();
r.use(authenticate);

const types = z.enum(['BLANKET', 'CLOTHING', 'WINTER_KIT', 'OTHER']);
const body = z.object({
  description: z.string().optional(), notes: z.string().optional(),
  collection: z.enum(['DROP_OFF', 'PICKUP']).default('DROP_OFF'), pickupAddress: z.string().optional(),
  items: z.array(z.object({ itemType: types, quantity: z.number().int().positive() })).min(1) });

async function donorId(user) {
  const p = await prisma.donorProfile.findUnique({ where: { userId: user.id } });
  if (!p) throw Object.assign(new Error('Only donor accounts can create donations'), { status: 403 });
  return p.id;
}
// Donors see only their own donations; admins see all.
const scope = (u) => (u.role === 'ADMIN' ? {} : { donor: { userId: u.id } });

r.get('/', wrap(async (req, res) => {
  const { status, type, q, page = 1, limit = 20, sort = 'desc' } = req.query;
  const where = { ...scope(req.user), ...(status && { status }),
    ...(type && { items: { some: { itemType: type } } }),
    ...(q && { OR: [{ description: { contains: q } }, { notes: { contains: q } }] }) };
  const [data, total] = await Promise.all([
    prisma.donation.findMany({ where, include: { items: true }, orderBy: { donatedAt: sort === 'asc' ? 'asc' : 'desc' },
      skip: (page - 1) * limit, take: Number(limit) }),
    prisma.donation.count({ where })]);
  res.json({ success: true, data, meta: { total, page: Number(page), limit: Number(limit) } });
}));

r.post('/', wrap(async (req, res) => {
  const d = body.parse(req.body);
  const { items, ...rest } = d;
  const data = await prisma.donation.create({ data: { ...rest, donorId: await donorId(req.user), items: { create: items } }, include: { items: true } });
  res.status(201).json({ success: true, data });
}));

r.get('/:id', wrap(async (req, res) => {
  const data = await prisma.donation.findFirst({ where: { id: +req.params.id, ...scope(req.user) }, include: { items: true } });
  if (!data) return res.status(404).json({ success: false, error: 'Not found' });
  res.json({ success: true, data });
}));

// Donors may edit their own PENDING donations; only admins change status.
r.put('/:id', wrap(async (req, res) => {
  const cur = await prisma.donation.findFirst({ where: { id: +req.params.id, ...scope(req.user) } });
  if (!cur) return res.status(404).json({ success: false, error: 'Not found' });
  if (req.user.role === 'ADMIN' && req.body.status) {
    const status = z.enum(['PENDING', 'CONFIRMED', 'COLLECTED', 'CANCELLED']).parse(req.body.status);
    if (cur.status === 'COLLECTED') return res.status(409).json({ success: false, error: 'Collected donations are final' });
    const data = await prisma.$transaction(async (tx) => {
      const don = await tx.donation.update({ where: { id: cur.id }, data: { status }, include: { items: true } });
      if (status === 'COLLECTED') for (const it of don.items) { // stock comes in exactly once
        const inv = await tx.inventory.findUnique({ where: { itemType: it.itemType } });
        const n = donationIn(inv, it.quantity);
        await tx.inventory.upsert({ where: { itemType: it.itemType }, update: n, create: { itemType: it.itemType, ...n } });
        await tx.inventoryTransaction.create({ data: { itemType: it.itemType, kind: 'DONATION_IN', quantity: it.quantity, refType: 'Donation', refId: don.id } });
      }
      return don;
    });
    return res.json({ success: true, data });
  }
  if (cur.status !== 'PENDING') return res.status(409).json({ success: false, error: 'Only pending donations can be edited' });
  const { items, ...rest } = body.parse(req.body);
  const data = await prisma.$transaction(async (tx) => {
    await tx.donationItem.deleteMany({ where: { donationId: cur.id } });
    return tx.donation.update({ where: { id: cur.id }, data: { ...rest, items: { create: items } }, include: { items: true } });
  });
  res.json({ success: true, data });
}));

r.delete('/:id', wrap(async (req, res) => {
  const cur = await prisma.donation.findFirst({ where: { id: +req.params.id, ...scope(req.user) } });
  if (!cur) return res.status(404).json({ success: false, error: 'Not found' });
  if (cur.status === 'COLLECTED') return res.status(409).json({ success: false, error: 'Collected donations cannot be deleted' });
  await prisma.donation.delete({ where: { id: cur.id } });
  res.json({ success: true });
}));
export default r;
