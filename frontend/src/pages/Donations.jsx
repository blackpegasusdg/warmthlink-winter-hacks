import { useCallback, useEffect, useState } from 'react';
import AppLayout from '../layouts/AppLayout.jsx';
import { Pattern } from '../components/Shapes.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { api } from '../services/api.js';

const TYPES = { BLANKET: 'Blankets', CLOTHING: 'Warm clothing', WINTER_KIT: 'Winter kits', OTHER: 'Other supplies' };
const blank = { itemType: 'BLANKET', quantity: 1, description: '', collection: 'DROP_OFF', pickupAddress: '', notes: '' };

export default function Donations() {
  const { user } = useAuth();
  const toast = useToast();
  const admin = user.role === 'ADMIN';
  const [rows, setRows] = useState(null);
  const [f, setF] = useState({ q: '', status: '', type: '', sort: 'desc' });
  const [form, setForm] = useState(null); // null = closed
  const [editId, setEditId] = useState(null);

  const load = useCallback(() => {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    api(`/donations?${qs}`).then(setRows).catch((e) => toast(e.message, true));
  }, [f, toast]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function save(e) {
    e.preventDefault();
    const { itemType, quantity, ...rest } = form;
    const body = { ...rest, items: [{ itemType, quantity: Number(quantity) }], pickupAddress: rest.collection === 'PICKUP' ? rest.pickupAddress : undefined };
    try {
      await api(editId ? `/donations/${editId}` : '/donations', { method: editId ? 'PUT' : 'POST', body });
      toast(editId ? 'Donation updated' : 'Donation registered'); setForm(null); setEditId(null); load();
    } catch (err) { toast(err.message, true); }
  }
  const edit = (d) => { setEditId(d.id); setForm({ ...blank, ...d.items[0], description: d.description || '', notes: d.notes || '', pickupAddress: d.pickupAddress || '', collection: d.collection }); };
  async function setStatus(d, status) {
    if (status === 'COLLECTED' && !window.confirm('Mark as collected? This adds the items to inventory and cannot be undone.')) return;
    try { await api(`/donations/${d.id}`, { method: 'PUT', body: { status } }); toast(`Marked ${status.toLowerCase()}`); load(); } catch (err) { toast(err.message, true); }
  }
  async function remove(d) {
    if (!window.confirm('Delete this donation?')) return;
    try { await api(`/donations/${d.id}`, { method: 'DELETE' }); toast('Donation deleted'); load(); } catch (err) { toast(err.message, true); }
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <AppLayout title="Donations">
      <div className="toolbar">
        <input type="search" placeholder="Search description or notes" aria-label="Search donations" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <select aria-label="Filter by status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="">All statuses</option>
          {['PENDING', 'CONFIRMED', 'COLLECTED', 'CANCELLED'].map((s) => <option key={s} value={s}>{s.toLowerCase()}</option>)}</select>
        <select aria-label="Filter by type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="">All types</option>
          {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select aria-label="Sort" value={f.sort} onChange={(e) => setF({ ...f, sort: e.target.value })}><option value="desc">Newest first</option><option value="asc">Oldest first</option></select>
        {user.role === 'DONOR' && <button className="btn btn-red" onClick={() => { setEditId(null); setForm(blank); }}>Register donation</button>}
      </div>

      {form && (
        <form className="panel" onSubmit={save}>
          <h2>{editId ? 'Edit donation' : 'Register a donation'}</h2>
          <label>Type<select value={form.itemType} onChange={set('itemType')}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Quantity<input type="number" min="1" required value={form.quantity} onChange={set('quantity')} /></label>
          <label>Description<input value={form.description} onChange={set('description')} /></label>
          <label>Collection<select value={form.collection} onChange={set('collection')}><option value="DROP_OFF">I will drop it off</option><option value="PICKUP">Please collect it</option></select></label>
          {form.collection === 'PICKUP' && <label>Pickup address<input required value={form.pickupAddress} onChange={set('pickupAddress')} /></label>}
          <label>Notes<input value={form.notes} onChange={set('notes')} /></label>
          <div className="row"><button className="btn btn-red">Save donation</button><button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button></div>
        </form>)}

      {!rows ? <p className="note">Loading</p> : rows.length === 0 ? (
        <div className="empty"><Pattern label="" /><p>{f.q || f.status || f.type ? 'No donations match these filters.' : 'No donations yet.'}</p></div>
      ) : (
        <div className="table-wrap"><table>
          <thead><tr><th>Date</th><th>Items</th><th>Collection</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{rows.map((d) => (
            <tr key={d.id}>
              <td>{new Date(d.donatedAt).toLocaleDateString()}</td>
              <td>{d.items.map((i) => `${i.quantity} ${TYPES[i.itemType]}`).join(', ')}{d.description && <small><br />{d.description}</small>}</td>
              <td>{d.collection === 'PICKUP' ? `Pickup: ${d.pickupAddress}` : 'Drop-off'}</td>
              <td><span className={`tag ${d.status}`}>{d.status.toLowerCase()}</span></td>
              <td className="acts">
                {admin && d.status !== 'COLLECTED' && d.status !== 'CANCELLED' && (<>
                  {d.status === 'PENDING' && <button onClick={() => setStatus(d, 'CONFIRMED')}>Confirm</button>}
                  <button onClick={() => setStatus(d, 'COLLECTED')}>Collected</button><button onClick={() => setStatus(d, 'CANCELLED')}>Cancel</button></>)}
                {!admin && d.status === 'PENDING' && <button onClick={() => edit(d)}>Edit</button>}
                {d.status !== 'COLLECTED' && <button onClick={() => remove(d)}>Delete</button>}
              </td>
            </tr>))}</tbody></table></div>)}
    </AppLayout>
  );
}
