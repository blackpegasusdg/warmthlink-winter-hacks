import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import Nav from '../components/Nav.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ mode }) {
  const isReg = mode === 'register';
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: params.get('role') === 'VOLUNTEER' ? 'VOLUNTEER' : 'DONOR' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (isReg && form.password.length < 8) return setError('Password must be at least 8 characters.');
    setBusy(true);
    try { isReg ? await register(form) : await login(form.email, form.password); nav('/app'); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <>
      <Nav />
      <main className="auth">
        <form onSubmit={submit} noValidate>
          <h1>{isReg ? 'Join WarmthLink' : 'Log in'}</h1>
          {error && <p className="error" role="alert">{error}</p>}
          {isReg && (<>
            <label>Full name<input value={form.fullName} onChange={set('fullName')} required autoComplete="name" /></label>
            <label>I want to<select value={form.role} onChange={set('role')}><option value="DONOR">Donate supplies</option><option value="VOLUNTEER">Volunteer to deliver</option></select></label></>)}
          <label>Email<input type="email" value={form.email} onChange={set('email')} required autoComplete="email" /></label>
          <label>Password
            <span className="pw"><input type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} required autoComplete={isReg ? 'new-password' : 'current-password'} />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
          <button className="btn btn-red" disabled={busy}>{busy ? 'Please wait' : isReg ? 'Create account' : 'Log in'}</button>
          <p>{isReg ? <>Already have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}</p>
        </form>
        <aside aria-hidden="true"><div className="a1" /><div className="a2" /><div className="a3" /></aside>
      </main>
    </>
  );
}
