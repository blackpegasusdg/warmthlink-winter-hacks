import { Router } from 'express';
import { prisma } from '../db.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { wrap } from '../middleware/error.js';
export const inventory = Router();
inventory.use(authenticate, requireRole('ADMIN'));
inventory.get('/', wrap(async (req, res) => {
  const data = (await prisma.inventory.findMany()).map(i => ({ ...i, lowStock: i.available <= i.lowStockAt }));
  res.json({ success: true, data });
}));
inventory.get('/transactions', wrap(async (req, res) => {
  const data = await prisma.inventoryTransaction.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  res.json({ success: true, data });
}));

export const dashboard = Router();
dashboard.use(authenticate, requireRole('ADMIN'));
// Every number is counted live from the database.
dashboard.get('/stats', wrap(async (req, res) => {
  const [donations, volunteers, beneficiaries, pendingRequests, delivered, pendingDeliveries, inv] = await Promise.all([
    prisma.donation.count(), prisma.volunteerProfile.count({ where: { user: { isActive: true } } }),
    prisma.beneficiary.count(), prisma.beneficiary.count({ where: { status: 'PENDING' } }),
    prisma.delivery.count({ where: { status: 'DELIVERED' } }),
    prisma.delivery.count({ where: { status: { in: ['PENDING', 'ASSIGNED', 'IN_TRANSIT'] } } }), prisma.inventory.findMany()]);
  const sum = (k) => inv.reduce((s, i) => s + i[k], 0);
  res.json({ success: true, data: { donations, volunteers, beneficiaries, pendingRequests, deliveredDeliveries: delivered,
    pendingDeliveries, stockAvailable: sum('available'), stockDelivered: sum('delivered') } });
}));
dashboard.get('/activity', wrap(async (req, res) => {
  res.json({ success: true, data: await prisma.activityLog.findMany({ orderBy: { createdAt: 'desc' }, take: 20 }) });
}));

// Public, no personal data. Demo records are excluded so sample data never looks like real impact.
export const publicStats = Router();
publicStats.get('/stats', wrap(async (req, res) => {
  const [deliveries, items, volunteers] = await Promise.all([
    prisma.delivery.count({ where: { status: 'DELIVERED', isDemo: false } }),
    prisma.deliveryItem.aggregate({ _sum: { quantity: true }, where: { delivery: { status: 'DELIVERED', isDemo: false } } }),
    prisma.volunteerProfile.count({ where: { user: { isActive: true, isDemo: false } } })]);
  res.json({ success: true, data: { deliveries, itemsDelivered: items._sum.quantity ?? 0, volunteers } });
}));
