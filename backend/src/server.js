import 'dotenv/config';
import app from './app.js';
if (!process.env.JWT_SECRET) { console.error('Set JWT_SECRET in backend/.env'); process.exit(1); }
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`WarmthLink API on http://localhost:${port}`));
