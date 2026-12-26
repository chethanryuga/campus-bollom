import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Sparkles,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { apiRequest } from './api/client.js';
import { useAuth } from './context/AuthContext.jsx';
import { roleLabels } from './lib/format.js';
import { Avatar, Brand, ConfirmDialog, Modal } from './components/BloomUI.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { PeoplePage } from './pages/PeoplePage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { SetupPage } from './pages/SetupPage.jsx';
import { TimetablePage } from './pages/TimetablePage.jsx';
import { AttendancePage } from './pages/AttendancePage.jsx';
import { AssignmentsPage } from './pages/AssignmentsPage.jsx';
import { FeesPage } from './pages/FeesPage.jsx';
import { ExamsPage } from './pages/ExamsPage.jsx';
import { AssistantPage } from './pages/AssistantPage.jsx';

const NAV = [
  ['Dashboard', LayoutDashboard, 'all'],
  ['People', Users, 'notstudent'],
  ['My profile', UserRound, 'all'],
  ['Academic setup', Layers, 'ADMIN'],
  ['Timetable', CalendarDays, 'all'],
  ['Attendance', ClipboardCheck, 'all'],
  ['Assignments', BookOpen, 'all'],
  ['Fees', Wallet, 'fee'],
  ['Exams & results', GraduationCap, 'all'],
  ['Bloom Assistant', Sparkles, 'all'],
];

const canSee = (rule, role) =>
  rule === 'all' ||
  (rule === 'notstudent' && role !== 'STUDENT') ||
  (rule === 'fee' && (role === 'ADMIN' || role === 'STUDENT')) ||
  rule === role;

export default function App() {
  const { user, loading: authLoading, isAuthenticated, login, logout } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState('Dashboard');
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState(null);
  const [confirmCfg, setConfirmCfg] = useState(null);
  const [toast, setToast] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await apiRequest('/data');
      setData(payload);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      refresh();
    } else {
      setData(null);
      setPage('Dashboard');
      setModal(null);
      setConfirmCfg(null);
    }
  }, [isAuthenticated, refresh]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  async function save(endpoint, body) {
    await apiRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    await refresh();
    setToast('Saved successfully!');
  }

  function requestConfirm(cfg) {
    if (cfg.endpoint && !cfg.onConfirm) {
      setConfirmCfg({
        title: cfg.title,
        message: cfg.message,
        confirmLabel: cfg.confirmLabel || 'Delete',
        danger: cfg.danger !== false,
        onConfirm: async () => {
          await apiRequest(cfg.endpoint, { method: cfg.method || 'DELETE' });
          await refresh();
          setToast('Deleted successfully!');
        },
      });
    } else {
      setConfirmCfg(cfg);
    }
  }

  function go(nextPage) {
    setPage(nextPage);
    setDrawer(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (authLoading || (isAuthenticated && loading && !data)) {
    return (
      <div className="full-state">
        <Brand />
        <div className="spinner" />
        <p>Loading your CampusBloom workspace…</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage onLogin={login} />;
  }

  if (!data && error) {
    return (
      <div className="full-state">
        <Brand />
        <AlertCircle size={32} color="#e11d48" />
        <h3>{error}</h3>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="primary" onClick={refresh}>
            <RefreshCw size={17} /> Retry
          </button>
          <button type="button" className="secondary" onClick={logout}>
            Back to sign in
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const pages = {
    Dashboard: <DashboardPage d={data} go={go} />,
    People: <PeoplePage d={data} open={setModal} confirmDelete={requestConfirm} />,
    'My profile': <ProfilePage d={data} />,
    'Academic setup': <SetupPage d={data} open={setModal} confirmDelete={requestConfirm} />,
    Timetable: <TimetablePage d={data} open={setModal} confirmDelete={requestConfirm} />,
    Attendance: <AttendancePage d={data} save={save} />,
    Assignments: <AssignmentsPage d={data} open={setModal} confirmDelete={requestConfirm} />,
    Fees: <FeesPage d={data} open={setModal} confirmDelete={requestConfirm} />,
    'Exams & results': (
      <ExamsPage d={data} open={setModal} save={save} confirmAction={requestConfirm} />
    ),
    'Bloom Assistant': <AssistantPage d={data} />,
  };

  return (
    <div className="app-shell">
      {drawer && <div className="mobile-overlay" onClick={() => setDrawer(false)} />}

      <aside className={`sidebar ${drawer ? 'opened' : ''}`}>
        <div className="side-top">
          <Brand />
          <button
            type="button"
            className="icon-button mobile-close"
            aria-label="Close menu"
            onClick={() => setDrawer(false)}
          >
            <X />
          </button>
        </div>

        <div className="side-label">WORKSPACE</div>
        <nav>
          {NAV.filter(([, , rule]) => canSee(rule, user.role)).map(([label, Icon]) => (
            <button
              type="button"
              key={label}
              className={page === label ? 'active' : ''}
              onClick={() => go(label)}
            >
              <Icon size={19} />
              <span>{label}</span>
              {page === label && <span className="active-indicator" />}
            </button>
          ))}
        </nav>

        <div className="side-bottom">
          <div className="sidebar-promo">
            <span>
              <Sparkles size={20} />
            </span>
            <strong>Need a hand?</strong>
            <small>Ask about your campus records.</small>
            <button type="button" onClick={() => go('Bloom Assistant')}>
              Ask Bloom <ArrowRight size={15} />
            </button>
          </div>
          <button type="button" className="logout" onClick={logout}>
            <LogOut size={19} /> Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              type="button"
              className="icon-button mobile-menu"
              aria-label="Open menu"
              onClick={() => setDrawer(true)}
            >
              <Menu />
            </button>
            <span>CampusBloom</span>
            <ChevronRight size={15} />
            <strong>{page}</strong>
          </div>

          <div className="top-user">
            <span className="date-label">
              <CalendarDays size={16} />
              {new Date().toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </span>
            <div className="top-profile">
              <Avatar name={user.fullName} />
              <div>
                <strong>{user.fullName}</strong>
                <small>{roleLabels[user.role] || user.role}</small>
              </div>
            </div>
          </div>
        </header>

        <div className="page-content" key={page}>
          {pages[page] || pages.Dashboard}
        </div>

        <footer className="footer">
          CampusBloom · PostgreSQL + Prisma + Express + React · Fictional demo data
        </footer>
      </main>

      {modal && <Modal config={modal} close={() => setModal(null)} onSave={save} />}
      {confirmCfg && <ConfirmDialog config={confirmCfg} close={() => setConfirmCfg(null)} />}

      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={19} />
          <span>{toast}</span>
          <button
            type="button"
            className="icon-button"
            aria-label="Dismiss notification"
            onClick={() => setToast('')}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
