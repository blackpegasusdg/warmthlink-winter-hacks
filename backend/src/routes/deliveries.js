import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { wrap } from '../middleware/error.js';
import { allocate, release, deliver, canMove, effectOf } from '../services/stock.js';
const r = Router();
r.use(authenticate);

const create = z.object({ beneficiaryId: z.number().int(), volunteerId: z.number().int().optional(),
  scheduledFor: z.coerce.date().optional(), notes: z.string().optional(),
  items: z.array(z.object({ itemType: z.enum(['BLANKET', 'CLOTHING', 'WINTER_KIT', 'OTHER']), quantity: z.number().int().positive() })).min(1) });

const log = (tx, itemType, kind, quantity, id) =>
  tx.inventoryTransaction.create({ data: { itemType, kind, quantity, refType: 'Delivery', refId: id } });
const save = (tx, itemType, n) => tx.inventory.update({ where: { itemType }, data: n });

r.get('/', wrap(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const mine = req.user.role === 'VOLUNTEER' ? { volunteer: { userId: req.user.id } } : {};
  const where = { ...mine, ...(status && { status }) };
  const [data, total] = await Promise.all([
    prisma.delivery.findMany({ where, include: { items: true, beneficiary: true, volunteer: { include: { user: { select: { fullName: true } } } } },
      orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: Number(limit) }),
    prisma.delivery.count({ where })]);
  res.json({ success: true, data, meta: { total, page: Number(page), limit: Number(limit) } });
}));

// Allocating stock and creating the delivery happen in ONE transaction.
r.post('/', requireRole('ADMIN'), wrap(async (req, res) => {
  const d = create.parse(req.body);
  const data = await prisma.$transaction(async (tx) => {
    const del = await tx.delivery.create({ data: { beneficiaryId: d.beneficiaryId, volunteerId: d.volunteerId,
      scheduledFor: d.scheduledFor, notes: d.notes, status: d.volunteerId ? 'ASSIGNED' : 'PENDING', items: { create: d.items } }, include: { items: true } });
    for (const it of d.items) {
      const inv = await tx.inventory.findUnique({ where: { itemType: it.itemType } });
      const n = allocate(inv, it.quantity, it.itemType); // throws 409 if not enough stock -> whole transaction rolls back
      await save(tx, it.itemType, n);
      await log(tx, it.itemType, 'ALLOCATE', it.quantity, del.id);
    }
    return del;
  });
  res.status(201).json({ success: true, data });
}));

r.get('/:id', wrap(async (req, res) => {
  const data = await prisma.delivery.findUnique({ where: { id: +req.params.id }, include: { items: true, beneficiary: true, volunteer: true } });
  if (!data) return res.status(404).json({ success: false, error: 'Not found' });
  res.json({ success: true, data });
}));

// Admins can change anything; a volunteer may only update their own delivery's status.
r.put('/:id', wrap(async (req, res) => {
  const { status, volunteerId, notes } = z.object({ status: z.enum(['PENDING', 'ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'FAILED', 'CANCELLED']).optional(),
    volunteerId: z.number().int().optional(), notes: z.string().optional() }).parse(req.body);
  const cur = await prisma.delivery.findUnique({ where: { id: +req.params.id }, include: { items: true, volunteer: true } });
  if (!cur) return res.status(404).json({ success: false, error: 'Not found' });
  if (req.user.role === 'VOLUNTEER' && (cur.volunteer?.userId !== req.user.id || volunteerId))
    return res.status(403).json({ success: false, error: 'Not your delivery' });
  if (req.user.role === 'DONOR') return res.status(403).json({ success: false, error: 'Not allowed' });
  if (status && !canMove(cur.status, status)) return res.status(409).json({ success: false, error: `Cannot move from ${cur.status} to ${status}` });

  const data = await prisma.$transaction(async (tx) => {
    if (status) {
      const effect = effectOf(cur.status, status);
      for (const it of effect ? cur.items : []) {
        const inv = await tx.inventory.findUnique({ where: { itemType: it.itemType } });
        await save(tx, it.itemType, effect === 'deliver' ? deliver(inv, it.quantity) : release(inv, it.quantity));
        await log(tx, it.itemType, effect === 'deliver' ? 'DELIVER' : 'RELEASE', it.quantity, cur.id);
      }
    }
    const done = status && ['DELIVERED', 'FAILED', 'CANCELLED'].includes(status);
    const upd = await tx.delivery.update({ where: { id: cur.id }, include: { items: true }, data: {
      ...(status && { status }), ...(notes && { notes }), ...(volunteerId && { volunteerId, ...(cur.status === 'PENDING' && !status && { status: 'ASSIGNED' }) }),
      ...(status === 'DELIVERED' && { completedAt: new Date() }) } });
    if (status === 'DELIVERED') await tx.beneficiary.update({ where: { id: cur.beneficiaryId }, data: { status: 'FULFILLED' } });
    await tx.activityLog.create({ data: { userId: req.user.id, action: 'DELIVERY_UPDATE', detail: `Delivery #${cur.id} ${done ? 'finished as' : 'now'} ${status ?? cur.status}` } });
    return upd;
  });
  res.json({ success: true, data });
}));
export default r;
