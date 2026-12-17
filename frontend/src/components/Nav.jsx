import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
export default function Nav() {
  const { user, logout } = useAuth();
  return (
    <header className="nav">
      <Link to="/" className="brand"><span className="dot" aria-hidden="true" />WarmthLink</Link>
      <nav aria-label="Main">
        <NavLink to="/#how">How it works</NavLink>
        {user ? (<><NavLink to="/app">Dashboard</NavLink><button className="btn btn-ghost" onClick={logout}>Log out</button></>)
          : (<><NavLink to="/login">Log in</NavLink><Link to="/register" className="btn btn-red">Join</Link></>)}
      </nav>
    </header>
  );
}
