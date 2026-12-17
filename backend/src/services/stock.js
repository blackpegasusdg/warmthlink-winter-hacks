// Pure inventory rules (no database) so they can be unit-tested.
export class StockError extends Error {
  constructor(msg) { super(msg); this.status = 409; }
}
const row = (r) => ({ available: r?.available ?? 0, allocated: r?.allocated ?? 0, delivered: r?.delivered ?? 0 });

export const donationIn = (r, q) => ({ ...row(r), available: row(r).available + q });

export function allocate(r, q, itemType = 'item') {
  const s = row(r);
  if (q > s.available) throw new StockError(`Not enough ${itemType}: ${s.available} available, ${q} requested`);
  return { ...s, available: s.available - q, allocated: s.allocated + q };
}
export function release(r, q) {
  const s = row(r);
  if (q > s.allocated) throw new StockError('Cannot release more than allocated');
  return { ...s, available: s.available + q, allocated: s.allocated - q };
}
export function deliver(r, q) {
  const s = row(r);
  if (q > s.allocated) throw new StockError('Cannot deliver more than allocated');
  return { ...s, allocated: s.allocated - q, delivered: s.delivered + q };
}

const OPEN = ['PENDING', 'ASSIGNED', 'IN_TRANSIT'];
const NEXT = { PENDING: OPEN.concat(['CANCELLED']), ASSIGNED: OPEN.concat(['FAILED', 'DELIVERED', 'CANCELLED']),
  IN_TRANSIT: ['IN_TRANSIT', 'DELIVERED', 'FAILED', 'CANCELLED'] };
export function canMove(from, to) { return (NEXT[from] || []).includes(to) || (from === 'PENDING' && to === 'ASSIGNED'); }
// What inventory effect does a status change have? 'deliver' | 'release' | null
export function effectOf(from, to) {
  if (!OPEN.includes(from)) return null;
  if (to === 'DELIVERED') return 'deliver';
  if (to === 'FAILED' || to === 'CANCELLED') return 'release';
  return null;
}
