import { useCallback, useEffect, useState } from 'react';
import AppLayout from '../layouts/AppLayout.jsx';
import { Pattern } from '../components/Shapes.jsx';
import { useToast } from '../components/Toast.jsx';
import { api } from '../services/api.js';

const blank = { name: '', contact: '', location: '', householdSize: 1, blanketsNeeded: 1, priority: 'MEDIUM' };
export default function Beneficiaries() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [f, setF] = useState({ q: '', status: '', priority: '' });
  const [form, setForm] = useState(null);
  const load = useCallback(() => {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    api(`/beneficiaries?${qs}`).then(setRows).catch((e) => toast(e.message, true));
  }, [f, toast]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    const body = { ...form, householdSize: +form.householdSize, blanketsNeeded: +form.blanketsNeeded, contact: form.contact || undefined };
    try { await api('/beneficiaries', { method: 'POST', body }); toast('Beneficiary registered'); setForm(null); load(); } catch (err) { toast(err.message, true); }
  }
  async function close(b) {
    try { await api(`/beneficiaries/${b.id}`, { method: 'PUT', body: { status: 'CLOSED' } }); toast('Request closed'); load(); } catch (err) { toast(err.message, true); }
  }
  async function remove(b) {
    if (!window.confirm(`Delete ${b.name}?`)) return;
    try { await api(`/beneficiaries/${b.id}`, { method: 'DELETE' }); toast('Beneficiary deleted'); load(); } catch (err) { toast(err.message, true); }
  }
  return (
    <AppLayout title="Beneficiaries">
      <p className="note">Use a household label rather than full personal details wherever you can. Only administrators can see these records.</p>
      <div className="toolbar">
        <input type="search" placeholder="Search name or location" aria-label="Search beneficiaries" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <select aria-label="Filter by status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="">All statuses</option><option value="PENDING">pending</option><option value="FULFILLED">fulfilled</option><option value="CLOSED">closed</option></select>
        <select aria-label="Filter by priority" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}><option value="">All priorities</option><option value="HIGH">high</option><option value="MEDIUM">medium</option><option value="LOW">low</option></select>
        <button className="btn btn-red" onClick={() => setForm(blank)}>Register beneficiary</button>
      </div>
      {form && (
        <form className="panel" onSubmit={save}>
          <h2>Register a beneficiary</h2>
          <label>Name or household label<input required value={form.name} onChange={set('name')} /></label>
          <label>Contact (optional)<input value={form.contact} onChange={set('contact')} /></label>
          <label>Location<input required value={form.location} onChange={set('location')} /></label>
          <label>Household size<input type="number" min="1" value={form.householdSize} onChange={set('householdSize')} /></label>
          <label>Blankets needed<input type="number" min="1" value={form.blanketsNeeded} onChange={set('blanketsNeeded')} /></label>
          <label>Priority<select value={form.priority} onChange={set('priority')}><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option></select></label>
          <div className="row"><button className="btn btn-red">Save beneficiary</button><button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button></div>
        </form>)}
      {!rows ? <p className="note">Loading</p> : rows.length === 0 ? (
        <div className="empty"><Pattern label="" /><p>No beneficiaries to show.</p></div>
      ) : (
        <div className="table-wrap"><table>
          <thead><tr><th>Name</th><th>Location</th><th>Household</th><th>Blankets</th><th>Priority</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{rows.map((b) => (
            <tr key={b.id}><td>{b.name}</td><td>{b.location}</td><td>{b.householdSize}</td><td>{b.blanketsNeeded}</td>
              <td><span className={`tag ${b.priority}`}>{b.priority.toLowerCase()}</span></td><td><span className={`tag ${b.status}`}>{b.status.toLowerCase()}</span></td>
              <td className="acts">{b.status === 'PENDING' && <button onClick={() => close(b)}>Close request</button>}<button onClick={() => remove(b)}>Delete</button></td></tr>))}</tbody></table></div>)}
    </AppLayout>
  );
}
