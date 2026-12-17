// DEMO DATA ONLY. Every record is flagged isDemo / has "[DEMO]" in its text.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const pw = process.env.SEED_PASSWORD;
if (!pw || pw.length < 8) { console.error('Set SEED_PASSWORD (8+ chars) in backend/.env first'); process.exit(1); }
const hash = await bcrypt.hash(pw, 10);
const mk = (email, fullName, role, profile) => prisma.user.upsert({ where: { email }, update: {},
  create: { email, fullName: `[DEMO] ${fullName}`, role, passwordHash: hash, isDemo: true, ...profile } });
await mk('admin@demo.warmthlink.test', 'Admin', 'ADMIN', {});
await mk('donor@demo.warmthlink.test', 'Donor', 'DONOR', { donor: { create: {} } });
await mk('volunteer@demo.warmthlink.test', 'Volunteer', 'VOLUNTEER', { volunteer: { create: { serviceArea: 'Demo area' } } });
for (const t of ['BLANKET', 'CLOTHING', 'WINTER_KIT', 'OTHER']) await prisma.inventory.upsert({ where: { itemType: t }, update: {}, create: { itemType: t } });
if (!(await prisma.beneficiary.count({ where: { isDemo: true } })))
  await prisma.beneficiary.create({ data: { name: '[DEMO] Household A', location: 'Demo location', householdSize: 4, blanketsNeeded: 4, priority: 'HIGH', isDemo: true } });
console.log('Demo data ready. Stock starts at 0: it only grows when a donation is marked COLLECTED.');
await prisma.$disconnect();
