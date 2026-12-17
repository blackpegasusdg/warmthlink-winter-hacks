import { useEffect, useState } from 'react';
import AppLayout from '../layouts/AppLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

const labels = { donations: 'Donations', volunteers: 'Active volunteers', beneficiaries: 'Beneficiaries', pendingRequests: 'Pending requests',
  deliveredDeliveries: 'Completed deliveries', pendingDeliveries: 'Pending deliveries', stockAvailable: 'Items in stock', stockDelivered: 'Items delivered' };

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { if (user.role === 'ADMIN') api('/dashboard/stats').then(setStats).catch((e) => setError(e.message)); }, [user]);
  return (
    <AppLayout title={`Hello, ${user.fullName.replace('[DEMO] ', '')}`}>
      <div>
        <p className="note">Signed in as {user.role.toLowerCase()}. More tools for this role arrive in the next stages.</p>
        {error && <p className="error" role="alert">{error}</p>}
        {stats && <dl className="stats grid">{Object.entries(labels).map(([k, l]) => <div key={k}><dd>{stats[k]}</dd><dt>{l}</dt></div>)}</dl>}
      </div>
    </AppLayout>
  );
}
