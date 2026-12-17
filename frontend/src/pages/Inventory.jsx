import { useEffect, useState } from 'react';
import AppLayout from '../layouts/AppLayout.jsx';
import { Pattern } from '../components/Shapes.jsx';
import { useToast } from '../components/Toast.jsx';
import { api } from '../services/api.js';

const TYPES = { BLANKET: 'Blankets', CLOTHING: 'Warm clothing', WINTER_KIT: 'Winter kits', OTHER: 'Other supplies' };
const KIND = { DONATION_IN: 'Donation received', ALLOCATE: 'Reserved for delivery', RELEASE: 'Returned to stock', DELIVER: 'Delivered' };

export default function Inventory() {
  const toast = useToast();
  const [inv, setInv] = useState(null);
  const [log, setLog] = useState(null);
  useEffect(() => {
    Promise.all([api('/inventory'), api('/inventory/transactions')]).then(([a, b]) => { setInv(a); setLog(b); }).catch((e) => toast(e.message, true));
  }, [toast]);
  return (
    <AppLayout title="Inventory">
      <p className="note">Stock rises when a donation is marked collected, is reserved when a delivery is created, and moves to delivered when the delivery is completed.</p>
      {!inv ? <p className="note">Loading</p> : (
        <dl className="stats grid">{inv.map((i) => (
          <div key={i.itemType}><dd>{i.available}</dd><dt>{TYPES[i.itemType]} available</dt>
            <small>{i.allocated} reserved, {i.delivered} delivered</small>
            {i.lowStock && <p><span className="tag HIGH">low stock</span></p>}</div>))}</dl>)}
      <h2 style={{ marginTop: 40 }}>History</h2>
      {!log ? null : log.length === 0 ? (
        <div className="empty"><Pattern label="" /><p>No stock movements yet. Mark a donation as collected to add the first items.</p></div>
      ) : (
        <div className="table-wrap"><table><thead><tr><th>When</th><th>Item</th><th>Movement</th><th>Quantity</th><th>Source</th></tr></thead>
          <tbody>{log.map((t) => (<tr key={t.id}><td>{new Date(t.createdAt).toLocaleString()}</td><td>{TYPES[t.itemType]}</td><td>{KIND[t.kind]}</td><td>{t.quantity}</td><td>{t.refType} #{t.refId}</td></tr>))}</tbody></table></div>)}
    </AppLayout>
  );
}
