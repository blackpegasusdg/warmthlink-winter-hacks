import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Landing from './pages/Landing.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Donations from './pages/Donations.jsx';
import Beneficiaries from './pages/Beneficiaries.jsx';
import Volunteers from './pages/Volunteers.jsx';
import Deliveries from './pages/Deliveries.jsx';
import Inventory from './pages/Inventory.jsx';

function Protected({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="note" style={{ padding: 32 }}>Loading</p>;
  if (!user) return <Navigate to="/login" replace />;
  return !role || user.role === role ? children : <Navigate to="/app" replace />;
}
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/app" element={<Protected><Dashboard /></Protected>} />
      <Route path="/app/donations" element={<Protected><Donations /></Protected>} />
      <Route path="/app/beneficiaries" element={<Protected role="ADMIN"><Beneficiaries /></Protected>} />
      <Route path="/app/volunteers" element={<Protected role="ADMIN"><Volunteers /></Protected>} />
      <Route path="/app/deliveries" element={<Protected><Deliveries /></Protected>} />
      <Route path="/app/inventory" element={<Protected role="ADMIN"><Inventory /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
