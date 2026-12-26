import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookMarked,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  Compass,
  Database,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { BloomMark, Brand } from '../components/BloomUI.jsx';

const DEMO_ACCOUNTS = [
  { role: 'ADMIN', label: 'Admin', email: 'admin@campuspulse.edu', Icon: ShieldCheck },
  { role: 'FACULTY', label: 'Faculty', email: 'faculty@campuspulse.edu', Icon: BookMarked },
  { role: 'STUDENT', label: 'Student', email: 'student@campuspulse.edu', Icon: GraduationCap },
  { role: 'COORDINATOR', label: 'Coordinator', email: 'coordinator@campuspulse.edu', Icon: Compass },
];

export function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dbOffline, setDbOffline] = useState(false);

  useEffect(() => {
    const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
    fetch(`${apiBase}/health`)
      .then((res) => res.json())
      .then((data) => setDbOffline(data?.database !== 'connected'))
      .catch(() => setDbOffline(false));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onLogin(email.trim(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-layout">
      <section className="login-visual">
        <Brand />
        <div className="login-copy">
          <div className="pill glass">
            <Sparkles size={15} /> Your campus, connected
          </div>
          <h1>
            Learn.
            <br />
            Lead.
            <br />
            <em>Bloom.</em>
          </h1>
          <p>
            One cheerful space to manage academics, celebrate progress, and make every campus day
            count — backed by PostgreSQL, Prisma, JWT &amp; bcrypt.
          </p>
          <div className="visual-chips">
            <span>
              <ClipboardCheck size={16} /> Attendance
            </span>
            <span>
              <BookOpen size={16} /> Learning
            </span>
            <span>
              <BarChart3 size={16} /> Recharts
            </span>
          </div>
        </div>
        <div className="orbit o1" />
        <div className="orbit o2" />
        <div className="orbit o3" />
        <div className="login-bloom" aria-hidden="true">
          <BloomMark size="huge" />
        </div>
        <div className="floating-art art1">
          <GraduationCap size={32} />
        </div>
        <div className="floating-art art2">
          <Sparkles size={32} />
        </div>
        <div className="floating-art art3">
          <BookOpen size={30} />
        </div>
        <small className="login-foot">CampusBloom · Fictional demo data only</small>
      </section>

      <section className="login-side">
        <form className="login-form" onSubmit={submit}>
          <div className="login-mobile-brand">
            <Brand />
          </div>
          <div className="login-welcome">
            <Sun size={22} /> Good to see you
          </div>
          <h2>Welcome back!</h2>
          <p className="muted">Sign in to your CampusBloom workspace.</p>

          {dbOffline && (
            <div className="error-box" style={{ background: '#fff7ed', color: '#9a3412', borderColor: '#fed7aa' }}>
              <Database size={17} />
              <span>PostgreSQL is offline. Ensure the database is running before signing in.</span>
            </div>
          )}

          <label>
            Email address
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@campuspulse.edu"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </label>

          {error && (
            <div className="error-box">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="primary login-submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
            <ArrowRight size={18} />
          </button>

          <div className="demo-divider">
            <span>Explore with fictional demo accounts</span>
          </div>
          <div className="demo-grid">
            {DEMO_ACCOUNTS.map(({ role, label, email: demoEmail, Icon }) => (
              <button
                type="button"
                key={role}
                className={`demo-button ${role}`}
                onClick={() => {
                  setEmail(demoEmail);
                  setPassword('Demo@1234');
                  setError('');
                }}
              >
                <Icon size={20} />
                {label}
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
          <p className="tiny muted" style={{ marginTop: 10 }}>
            Seed password: <code>Demo@1234</code>. Click any role above to fill credentials, then
            click Sign in.
          </p>
        </form>
      </section>
    </div>
  );
}
