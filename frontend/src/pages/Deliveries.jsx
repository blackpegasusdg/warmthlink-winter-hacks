import { useCallback, useEffect, useState } from 'react';
import AppLayout from '../layouts/AppLayout.jsx';
import { Pattern } from '../components/Shapes.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { api } from '../services/api.js';

const TYPES = { BLANKET: 'Blankets', CLOTHING: 'Warm clothing', WINTER_KIT: 'Winter kits', OTHER: 'Other supplies' };
const LABEL = { PENDING: 'pending', ASSIGNED: 'assigned', IN_TRANSIT: 'in transit', DELIVERED: 'delivered', FAILED: 'failed', CANCELLED: 'cancelled' };
const OPEN = ['PENDING', 'ASSIGNED', 'IN_TRANSIT'];

export default function Deliveries() {
  const { user } = useAuth();
  const toast = useToast();
  const admin = user.role === 'ADMIN';
  const [rows, setRows] = useState(null);
  const [status, setStatus] = useState('');
  const [form, setForm] = useState(null);
  const [opts, setOpts] = useState({ ben: [], vol: [], stock: [] });

  const load = useCallback(() => {
    api(`/deliveries${status ? `?status=${status}` : ''}`).then(setRows).catch((e) => toast(e.message, true));
  }, [status, toast]);
  useEffect(load, [load]);

  async function openForm() {
    try {
      const [ben, vol, stock] = await Promise.all([api('/beneficiaries?status=PENDING&limit=100'), api('/volunteers?active=true&limit=100'), api('/inventory')]);
      setOpts({ ben, vol, stock });
      setForm({ beneficiaryId: ben[0]?.id ?? '', volunteerId: '', scheduledFor: '', notes: '', items: [{ itemType: 'BLANKET', quantity: 1 }] });
    } catch (e) { toast(e.message, true); }
  }
  const avail = (t) => opts.stock.find((s) => s.itemType === t)?.available ?? 0;
  const setItem = (i, k, v) => setForm({ ...form, items: form.items.map((it, n) => (n === i ? { ...it, [k]: v } : it)) });

  async function create(e) {
    e.preventDefault();
    if (!form.beneficiaryId) return toast('Choose a beneficiary first', true);
    const body = { beneficiaryId: +form.beneficiaryId, notes: form.notes || undefined, scheduledFor: form.scheduledFor || undefined,
      volunteerId: form.volunteerId ? +form.volunteerId : undefined, items: form.items.map((i) => ({ ...i, quantity: +i.quantity })) };
    try { await api('/deliveries', { method: 'POST', body }); toast('Delivery created and stock reserved'); setForm(null); load(); } catch (err) { toast(err.message, true); }
  }
  async function update(d, body, ask) {
    if (ask && !window.confirm(ask)) return;
    try { await api(`/deliveries/${d.id}`, { method: 'PUT', body }); toast('Delivery updated'); load(); } catch (err) { toast(err.message, true); }
  }

  return (
    <AppLayout title={admin ? 'Deliveries' : 'My deliveries'}>
      <div className="toolbar">
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>
          {Object.entries(LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        {admin && <button className="btn btn-red" onClick={openForm}>Create delivery</button>}
      </div>

      {form && (
        <form className="panel" onSubmit={create}>
          <h2>Create a delivery</h2>
          {opts.ben.length === 0 && <p className="error" style={{ gridColumn: '1/-1' }}>No pending beneficiaries. Register one first.</p>}
          <label>Beneficiary<select value={form.beneficiaryId} onChange={(e) => setForm({ ...form, beneficiaryId: e.target.value })}>
            {opts.ben.map((b) => <option key={b.id} value={b.id}>{b.name}, {b.location} (needs {b.blanketsNeeded})</option>)}</select></label>
          <label>Volunteer (optional)<select value={form.volunteerId} onChange={(e) => setForm({ ...form, volunteerId: e.target.value })}><option value="">Assign later</option>
            {opts.vol.map((v) => <option key={v.id} value={v.id}>{v.user.fullName}</option>)}</select></label>
          <label>Delivery date<input type="date" value={form.scheduledFor} onChange={(e) => setForm({ ...form, scheduledFor: e.target.value })} /></label>
          {form.items.map((it, i) => (
            <div key={i} className="itemrow">
              <label>Item<select value={it.itemType} onChange={(e) => setItem(i, 'itemType', e.target.value)}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v} ({avail(k)} in stock)</option>)}</select></label>
              <label>Quantity<input type="number" min="1" max={avail(it.itemType) || undefined} value={it.quantity} onChange={(e) => setItem(i, 'quantity', e.target.value)} /></label>
              {form.items.length > 1 && <button type="button" className="btn" onClick={() => setForm({ ...form, items: form.items.filter((_, n) => n !== i) })}>Remove</button>}
            </div>))}
          <div className="row"><button type="button" className="btn" onClick={() => setForm({ ...form, items: [...form.items, { itemType: 'CLOTHING', quantity: 1 }] })}>Add another item</button></div>
          <label>Notes<input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
          <div className="row"><button className="btn btn-red">Reserve stock and create</button><button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button></div>
        </form>)}

      {!rows ? <p className="note">Loading</p> : rows.length === 0 ? (
        <div className="empty"><Pattern label="" /><p>{admin ? 'No deliveries yet. Create one once stock is available and a household is waiting.' : 'No deliveries are assigned to you yet.'}</p></div>
      ) : (
        <div className="table-wrap"><table>
          <thead><tr><th>#</th><th>Household</th><th>Items</th><th>Volunteer</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{rows.map((d) => (
            <tr key={d.id}><td>{d.id}</td>
              <td>{d.beneficiary.name}<small><br />{d.beneficiary.location}</small></td>
              <td>{d.items.map((i) => `${i.quantity} ${TYPES[i.itemType]}`).join(', ')}</td>
              <td>{d.volunteer?.user.fullName || 'Unassigned'}</td>
              <td>{d.scheduledFor ? new Date(d.scheduledFor).toLocaleDateString() : '–'}</td>
              <td><span className={`tag ${d.status === 'DELIVERED' ? 'FULFILLED' : d.status === 'IN_TRANSIT' ? 'CONFIRMED' : d.status === 'FAILED' ? 'HIGH' : d.status}`}>{LABEL[d.status]}</span></td>
              <td className="acts">
                {OPEN.includes(d.status) && (<>
                  {d.status !== 'IN_TRANSIT' && <button onClick={() => update(d, { status: 'IN_TRANSIT' })}>Start delivery</button>}
                  <button onClick={() => update(d, { status: 'DELIVERED' }, 'Mark as delivered? Inventory will be updated.')}>Delivered</button>
                  <button onClick={() => update(d, { status: 'FAILED' }, 'Mark as failed? The stock returns to inventory.')}>Failed</button>
                  {admin && <button onClick={() => update(d, { status: 'CANCELLED' }, 'Cancel this delivery? The stock returns to inventory.')}>Cancel</button>}
                  {admin && !d.volunteerId && (
                    <select aria-label="Assign volunteer" defaultValue="" onChange={(e) => e.target.value && update(d, { volunteerId: +e.target.value })} onFocus={() => !opts.vol.length && api('/volunteers?active=true&limit=100').then((v) => setOpts((o) => ({ ...o, vol: v })))}>
                      <option value="">Assign volunteer</option>{opts.vol.map((v) => <option key={v.id} value={v.id}>{v.user.fullName}</option>)}</select>)}
                </>)}
              </td></tr>))}</tbody></table></div>)}
    </AppLayout>
  );
}
