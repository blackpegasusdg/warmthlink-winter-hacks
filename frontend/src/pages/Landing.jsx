import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Boxes, HandHeart, Truck, CheckCircle2 } from 'lucide-react';
import Nav from '../components/Nav.jsx';
import { HeroArt, Pattern } from '../components/Shapes.jsx';
import { api } from '../services/api.js';

const steps = [
  { icon: Gift, t: 'Donors give', d: 'Blankets, warm clothing and winter kits are registered with a pickup or drop-off plan.' },
  { icon: Boxes, t: 'Stock is counted', d: 'Collected donations raise the inventory. Nothing is promised that is not on the shelf.' },
  { icon: HandHeart, t: 'Households ask', d: 'Beneficiaries are recorded with the number of blankets needed and how urgent it is.' },
  { icon: Truck, t: 'Volunteers deliver', d: 'An admin matches stock, household and volunteer. Every delivery is traceable.' },
  { icon: CheckCircle2, t: 'Delivery is closed', d: 'Marking it delivered updates inventory and the record in one step.' },
];

export default function Landing() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState(false);
  useEffect(() => { api('/public/stats').then(setS).catch(() => setErr(true)); }, []);
  const stat = (v) => (s ? v : '–');
  return (
    <>
      <Nav />
      <main>
        <section className="hero">
          <div className="hero-copy">
            <h1>Every blanket<br />finds a bed.</h1>
            <p>WarmthLink connects people who have winter supplies with the households that need them, and keeps every blanket accounted for from donation to doorstep.</p>
            <div className="row">
              <Link to="/register" className="btn btn-red">Donate supplies</Link>
              <Link to="/register?role=VOLUNTEER" className="btn btn-blue">Volunteer to deliver</Link>
            </div>
          </div>
          <HeroArt />
        </section>

        <section className="band" aria-labelledby="impact">
          <h2 id="impact">Recorded impact</h2>
          {err ? <p>Impact figures are unavailable right now. Start the backend to see them.</p> : (
            <dl className="stats">
              <div><dd>{stat(s?.itemsDelivered)}</dd><dt>items delivered</dt></div>
              <div><dd>{stat(s?.deliveries)}</dd><dt>deliveries completed</dt></div>
              <div><dd>{stat(s?.volunteers)}</dd><dt>active volunteers</dt></div>
            </dl>)}
          <p className="note">Counted live from real records. Demonstration data is never included.</p>
        </section>

        <section id="how" className="how" aria-labelledby="hw">
          <h2 id="hw">How it works</h2>
          <ol>
            {steps.map(({ icon: I, t, d }) => (
              <li key={t}><I size={28} aria-hidden="true" /><h3>{t}</h3><p>{d}</p></li>))}
          </ol>
        </section>

        <section className="split">
          <div className="split-red"><h2>Have a spare blanket?</h2><p>Register a donation in a minute. We handle collection and delivery.</p><Link to="/register" className="btn btn-light">Register a donation</Link></div>
          <div className="split-blue"><h2>Have a free weekend?</h2><p>Volunteers pick up delivery tasks in their own area and update progress from their phone.</p><Link to="/register?role=VOLUNTEER" className="btn btn-light">Become a volunteer</Link></div>
        </section>

        <section className="band" aria-labelledby="recent">
          <h2 id="recent">Recent relief activity</h2>
          <div className="empty"><Pattern label="" /><p>No completed relief activity has been recorded yet. The first delivery will appear here.</p></div>
        </section>
      </main>
      <footer className="footer"><span className="brand"><span className="dot" aria-hidden="true" />WarmthLink</span><p>A winter relief project for Winter Hacks, inspired by Blanket Run.</p></footer>
    </>
  );
}
