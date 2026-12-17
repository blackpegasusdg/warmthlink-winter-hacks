import { NavLink } from 'react-router-dom';
import Nav from '../components/Nav.jsx';
import { useAuth } from '../context/AuthContext.jsx';
export default function AppLayout({ title, children }) {
  const { user } = useAuth();
  const admin = user.role === 'ADMIN';
  return (
    <>
      <Nav />
      <div className="shell">
        <aside className="side" aria-label="Sections">
          <NavLink to="/app" end>Dashboard</NavLink>
          {user.role !== 'VOLUNTEER' && <NavLink to="/app/donations">Donations</NavLink>}
          {user.role !== 'DONOR' && <NavLink to="/app/deliveries">Deliveries</NavLink>}
          {admin && <><NavLink to="/app/inventory">Inventory</NavLink><NavLink to="/app/beneficiaries">Beneficiaries</NavLink><NavLink to="/app/volunteers">Volunteers</NavLink></>}
        </aside>
        <main className="content"><h1>{title}</h1>{children}</main>
      </div>
    </>
  );
}
