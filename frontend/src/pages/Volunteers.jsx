import { useCallback, useEffect, useState } from 'react';
import AppLayout from '../layouts/AppLayout.jsx';
import { Pattern } from '../components/Shapes.jsx';
import { useToast } from '../components/Toast.jsx';
import { api } from '../services/api.js';

const blank = { fullName: '', email: '', tempPassword: '', phone: '', serviceArea: '', availability: '', skills: '' };
export default function Volunteers() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [f, setF] = useState({ q: '', active: '' });
  const [form, setForm] = useState(null);
  const load = useCallback(() => {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    api(`/volunteers?${qs}`).then(setRows).catch((e) => toast(e.message, true));
  }, [f, toast]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    try { await api('/volunteers', { method: 'POST', body: form }); toast('Volunteer registered'); setForm(null); load(); } catch (err) { toast(err.message, true); }
  }
  async function toggle(v) {
    const next = !v.user.isActive;
    if (!next && !window.confirm(`Deactivate ${v.user.fullName}?`)) return;
    try { await api(`/volunteers/${v.id}`, { method: 'PUT', body: { isActive: next } }); toast(next ? 'Volunteer activated' : 'Volunteer deactivated'); load(); } catch (err) { toast(err.message, true); }
  }
  return (
    <AppLayout title="Volunteers">
      <div className="toolbar">
        <input type="search" placeholder="Search name or email" aria-label="Search volunteers" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <select aria-label="Filter by account status" value={f.active} onChange={(e) => setF({ ...f, active: e.target.value })}><option value="">All accounts</option><option value="true">Active</option><option value="false">Inactive</option></select>
        <button className="btn btn-red" onClick={() => setForm(blank)}>Register volunteer</button>
      </div>
      {form && (
        <form className="panel" onSubmit={save}>
          <h2>Register a volunteer</h2>
          <label>Full name<input required value={form.fullName} onChange={set('fullName')} /></label>
          <label>Email<input type="email" required value={form.email} onChange={set('email')} /></label>
          <label>Temporary password (8+ characters, share it privately)<input type="password" minLength="8" required value={form.tempPassword} onChange={set('tempPassword')} autoComplete="new-password" /></label>
          <label>Phone<input value={form.phone} onChange={set('phone')} /></label>
          <label>Service area<input value={form.serviceArea} onChange={set('serviceArea')} /></label>
          <label>Availability<input value={form.availability} onChange={set('availability')} /></label>
          <label>Skills<input value={form.skills} onChange={set('skills')} /></label>
          <div className="row"><button className="btn btn-red">Save volunteer</button><button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button></div>
        </form>)}
      {!rows ? <p className="note">Loading</p> : rows.length === 0 ? (
        <div className="empty"><Pattern label="" /><p>No volunteers to show.</p></div>
      ) : (
        <div className="table-wrap"><table>
          <thead><tr><th>Name</th><th>Service area</th><th>Availability</th><th>Deliveries</th><th>Joined</th><th>Account</th></tr></thead>
          <tbody>{rows.map((v) => (
            <tr key={v.id}><td>{v.user.fullName}<small><br />{v.user.email}</small></td><td>{v.serviceArea || '–'}</td><td>{v.availability || '–'}</td>
              <td>{v._count.deliveries}</td><td>{new Date(v.user.createdAt).toLocaleDateString()}</td>
              <td className="acts"><span className={`tag ${v.user.isActive ? 'ACTIVE' : 'CANCELLED'}`}>{v.user.isActive ? 'active' : 'inactive'}</span><button onClick={() => toggle(v)}>{v.user.isActive ? 'Deactivate' : 'Activate'}</button></td></tr>))}</tbody></table></div>)}
    </AppLayout>
  );
}
