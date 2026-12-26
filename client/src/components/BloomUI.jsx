import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  GraduationCap,
  Layers,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { downloadCsv, initials } from '../lib/format.js';

export function BloomMark({ size = 'normal' }) {
  return (
    <span className={`bloom-mark bloom-${size}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <b />
    </span>
  );
}

export function Brand() {
  return (
    <div className="brand">
      <BloomMark />
      <div>
        Campus<span>Bloom</span>
        <small>ACADEMIC SPACE</small>
      </div>
    </div>
  );
}

export function Empty({ text = 'Nothing to show yet.', sub = 'New records will appear here.' }) {
  return (
    <div className="empty">
      <div>
        <Layers size={25} />
      </div>
      <strong>{text}</strong>
      <span>{sub}</span>
    </div>
  );
}

export function Badge({ value }) {
  const map = {
    Present: 'green',
    PRESENT: 'green',
    Late: 'amber',
    LATE: 'amber',
    Absent: 'red',
    ABSENT: 'red',
    Paid: 'green',
    Partial: 'amber',
    Pending: 'red',
    Submitted: 'green',
    Overdue: 'red',
    Open: 'purple',
    Published: 'green',
    Draft: 'amber',
    STUDENT: 'blue',
    FACULTY: 'purple',
    COORDINATOR: 'amber',
    ADMIN: 'purple',
  };
  return <span className={`badge ${map[value] || 'neutral'}`}>{value}</span>;
}

export function Avatar({ name, index = 0 }) {
  return <span className={`avatar tone${index % 5}`}>{initials(name)}</span>;
}

export function Header({ title, subtitle, children }) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="heading-actions">{children}</div>
    </div>
  );
}

export function Action({ children, onClick, icon: Icon = Plus }) {
  return (
    <button type="button" className="primary" onClick={onClick}>
      <Icon size={17} />
      {children}
    </button>
  );
}

export function Card({ title, children, extra, className = '' }) {
  return (
    <section className={`card ${className}`}>
      <div className="card-title">
        <h3>{title}</h3>
        {extra}
      </div>
      {children}
    </section>
  );
}

export function Stat({ label, value, detail, icon: Icon, color }) {
  return (
    <div className={`stat-card ${color}`}>
      <div className="stat-top">
        <span className="stat-icon">
          <Icon size={22} />
        </span>
        <span className="stat-trend">
          <ArrowUpRight size={16} />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-detail">{detail}</div>
    </div>
  );
}

export function Table({ rows = [], columns, empty, search = true, exportName, exportRows }) {
  const [q, setQ] = useState('');
  const filtered = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="table-card">
      {(search || exportName) && (
        <div className="table-toolbar">
          {search && (
            <div className="search">
              <Search size={18} />
              <input
                aria-label="Search records"
                placeholder="Search records..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          )}
          <span className="muted tiny">{filtered.length} records</span>
          {exportName && (
            <button
              type="button"
              className="secondary"
              onClick={() => downloadCsv(exportRows ? exportRows(filtered) : filtered, exportName)}
              disabled={!filtered.length}
            >
              <Download size={16} /> CSV
            </button>
          )}
        </div>
      )}
      {filtered.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c[0]}>{c[0]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => (
                <tr key={r.id ?? i}>
                  {columns.map((c, j) => (
                    <td key={j}>{typeof c[1] === 'function' ? c[1](r, i) : r[c[1]] ?? '—'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty text={empty} />
      )}
    </div>
  );
}

export function Modal({ config, close, onSave }) {
  const [values, setValues] = useState(config.initial || {});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const listener = (e) => {
      if (e.key === 'Escape' && !saving) close();
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [saving, close]);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(config.endpoint, { ...values, ...config.fixed });
      close();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) close();
      }}
    >
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-head">
          <div>
            <h2 id="modal-title">{config.title}</h2>
            <p>{config.description || 'Fill in the details below.'}</p>
          </div>
          <button type="button" className="icon-button" aria-label="Close dialog" onClick={close} disabled={saving}>
            <X />
          </button>
        </div>
        <form onSubmit={submit}>
          <div className="modal-fields">
            {config.fields
              .filter((f) => !f.show || f.show(values))
              .map((f, i) => (
                <label key={f.name}>
                  {f.label}
                  {f.type === 'select' ? (
                    <select
                      autoFocus={i === 0}
                      required={!f.optional}
                      value={values[f.name] ?? ''}
                      onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                    >
                      <option value="">Select {f.label.toLowerCase()}</option>
                      {(typeof f.options === 'function' ? f.options(values) : f.options || []).map((o) => (
                        <option key={o.value ?? o} value={o.value ?? o}>
                          {o.label ?? o}
                        </option>
                      ))}
                    </select>
                  ) : f.type === 'textarea' ? (
                    <textarea
                      rows="4"
                      required={!f.optional}
                      value={values[f.name] ?? ''}
                      onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                    />
                  ) : (
                    <input
                      autoFocus={i === 0}
                      required={!f.optional}
                      type={f.type || 'text'}
                      min={f.min}
                      max={f.max}
                      step={f.step || (f.type === 'number' ? 'any' : undefined)}
                      value={values[f.name] ?? ''}
                      onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                      placeholder={f.placeholder || ''}
                    />
                  )}
                </label>
              ))}
          </div>
          {error && (
            <div className="error-box">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="secondary" onClick={close} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? 'Saving…' : config.submit || 'Save record'}
              <CheckCircle2 size={17} />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export function ConfirmDialog({ config, close }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleConfirm() {
    setBusy(true);
    setError('');
    try {
      await config.onConfirm();
      close();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) close();
      }}
    >
      <section className="modal" role="alertdialog" aria-modal="true" style={{ maxWidth: 420 }}>
        <div className="modal-head">
          <div>
            <h2>{config.title || 'Are you sure?'}</h2>
            <p>{config.message}</p>
          </div>
          <button type="button" className="icon-button" aria-label="Close" onClick={close} disabled={busy}>
            <X />
          </button>
        </div>
        {error && (
          <div className="error-box">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={close} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={config.danger === false ? 'primary' : 'danger'}
            onClick={handleConfirm}
            disabled={busy}
          >
            {config.danger !== false && <Trash2 size={16} />}
            {busy ? 'Processing…' : config.confirmLabel || 'Delete'}
          </button>
        </div>
      </section>
    </div>
  );
}
