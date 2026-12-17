import { ZodError } from 'zod';
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError)
    return res.status(400).json({ success: false, error: 'Validation failed', details: err.issues.map(i => `${i.path.join('.')}: ${i.message}`) });
  if (err.code === 'P2002') return res.status(409).json({ success: false, error: 'Already exists' });
  if (err.code === 'P2025') return res.status(404).json({ success: false, error: 'Not found' });
  if (err.status) return res.status(err.status).json({ success: false, error: err.message });
  console.error(err);
  res.status(500).json({ success: false, error: 'Server error' });
}
export const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
