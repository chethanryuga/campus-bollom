import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Copy,
  GraduationCap,
  Lightbulb,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { Avatar, BloomMark, Card, Header } from '../components/BloomUI.jsx';

const STARTING_MESSAGE = {
  role: 'bot',
  text: "Hey! I'm Bloom, your campus copilot. Ask me about your records, attendance targets, deadlines, timetable, fees, or study questions. What would you like to explore?",
  source: 'CampusBloom guide',
};

export function AssistantPage({ d }) {
  const [messages, setMessages] = useState([STARTING_MESSAGE]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(-1);
  const endRef = useRef(null);

  const config = d?.assistant || { provider: 'Local', mode: 'Campus intelligence · offline' };
  const generative = config.provider !== 'Local';
  const role = d?.user?.role;

  const prompts = [
    {
      icon: ClipboardCheck,
      title: 'Attendance insights',
      question: 'Show my attendance by subject and how many more classes I need to reach 95%',
      color: 'mint',
    },
    {
      icon: CalendarDays,
      title: 'Plan my day',
      question: 'What classes are scheduled today?',
      color: 'sky',
    },
    {
      icon: BookOpen,
      title: 'Upcoming deadlines',
      question: 'What assignments are due next and what do I still need to submit?',
      color: 'peach',
    },
    {
      icon: GraduationCap,
      title: 'Check results',
      question: 'Show my published exam results and average percentage',
      color: 'lavender',
    },
    {
      icon: Wallet,
      title: 'Fee overview',
      question: 'What is the outstanding fee balance?',
      color: 'mint',
    },
    {
      icon: Lightbulb,
      title: 'Study help',
      question: 'Explain data structures with examples',
      color: 'sky',
    },
  ].filter((p) => !((role === 'FACULTY' || role === 'COORDINATOR') && p.title === 'Fee overview'));

  useEffect(() => {
    if (messages.length > 1 || busy) {
      const list = endRef.current?.parentElement;
      list?.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, busy]);

  async function ask(question) {
    if (!question.trim() || busy) return;
    const history = messages
      .filter((_, i) => i > 0)
      .map((m) => ({ role: m.role, text: m.text }))
      .slice(-8);

    setQ('');
    setBusy(true);
    setMessages((m) => [...m, { role: 'user', text: question }]);

    try {
      const res = await apiRequest('/chat', {
        method: 'POST',
        body: JSON.stringify({ question, history }),
      });
      setMessages((m) => [
        ...m,
        {
          role: 'bot',
          text: res.answer,
          source: res.source,
          mode: res.mode,
          notice: res.notice,
        },
      ]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        {
          role: 'bot',
          text: `I couldn't complete that request. ${err.message}`,
          source: 'Connection error',
          notice: 'Try again in a moment.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function copyMessage(text, idx) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(idx);
      setTimeout(() => setCopied(-1), 1500);
    } catch {
      setCopied(-1);
    }
  }

  const initial = messages.length === 1;

  return (
    <>
      <Header title="Bloom Assistant" subtitle="Your personal campus and learning companion." />

      <div className="assistant-layout">
        <section className="chat-card chat-v2">
          <div className="chat-head">
            <BloomMark size="chat" />
            <div className="chat-heading">
              <h3>
                Bloom{' '}
                <span className="mode-pill">
                  <i />
                  {generative ? `${config.provider} enabled` : 'Offline campus mode'}
                </span>
              </h3>
              <small>
                {generative
                  ? 'Generative AI + anonymized scoped campus data'
                  : 'Deterministic campus intelligence · role-scoped'}
              </small>
            </div>
            <button
              type="button"
              className="chat-reset"
              disabled={busy}
              onClick={() => {
                setMessages([STARTING_MESSAGE]);
                setQ('');
              }}
              aria-label="Start new chat"
            >
              <RefreshCw size={16} />
              <span>New chat</span>
            </button>
          </div>

          <div className="chat-messages" aria-live="polite">
            {initial ? (
              <div className="chat-intro">
                <BloomMark size="large" />
                <h2>How can I help you bloom today?</h2>
                <p>
                  Explore attendance insights, find deadlines, check fees, get study help, or plan
                  your week.
                </p>
                <div className="chat-prompts">
                  {prompts.slice(0, 4).map(({ icon: Icon, title, question, color }) => (
                    <button key={title} type="button" onClick={() => ask(question)} disabled={busy}>
                      <span className={`quick-icon ${color}`}>
                        <Icon size={18} />
                      </span>
                      <div>
                        <strong>{title}</strong>
                        <small>{question}</small>
                      </div>
                      <ChevronRight size={15} />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => (
                <div className={`message ${m.role}`} key={i}>
                  {m.role === 'bot' && <BloomMark size="mini" />}
                  <div className="message-content">
                    <div className="message-label">
                      {m.role === 'bot' ? 'Bloom' : 'You'}
                      {m.mode && <span>{m.mode}</span>}
                    </div>
                    <p>{m.text}</p>
                    {m.notice && (
                      <div className="chat-notice">
                        <AlertCircle size={15} />
                        <span>{m.notice}</span>
                      </div>
                    )}
                    {m.role === 'bot' && (
                      <div className="message-footer">
                        <small>{m.source || 'Campus assistant'}</small>
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() => copyMessage(m.text, i)}
                          aria-label="Copy answer"
                        >
                          {copied === i ? <CheckCircle2 size={15} /> : <Copy size={15} />}
                        </button>
                      </div>
                    )}
                  </div>
                  {m.role === 'user' && <Avatar name={d?.user?.fullName || 'You'} />}
                </div>
              ))
            )}

            {busy && (
              <div className="message bot">
                <BloomMark size="mini" />
                <div className="thinking">
                  <span />
                  <span />
                  <span />
                  <small>Bloom is thinking…</small>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="chat-composer">
            <form
              className="chat-input"
              onSubmit={(e) => {
                e.preventDefault();
                ask(q);
              }}
            >
              <input
                aria-label="Ask Bloom"
                value={q}
                maxLength={1500}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Ask anything about campus or study topics…"
              />
              <button
                type="submit"
                className="primary"
                aria-label="Send message"
                disabled={busy || !q.trim()}
              >
                <Send size={19} />
              </button>
            </form>
            <small className="chat-disclosure">
              {generative
                ? 'AI answers may contain mistakes. Personal names, emails, and reg IDs are stripped before sending scoped demo context.'
                : 'Offline mode answers multi-topic campus & study queries with zero external API keys. Add GEMINI_API_KEY or OPENAI_API_KEY in server/.env for generative AI.'}
            </small>
          </div>
        </section>

        <aside className="assistant-side">
          <div className="assistant-panel">
            <div className="panel-icon">
              <Sparkles size={22} />
            </div>
            <h3>Make campus simpler.</h3>
            <p>Ask natural questions — no need to memorize commands.</p>
            <div className="assistant-mode-card">
              <div className="signal-dot" />
              <div>
                <strong>{generative ? 'Generative AI active' : 'Campus mode active'}</strong>
                <small>{generative ? config.model : 'No API key required'}</small>
              </div>
            </div>
          </div>

          <Card title="Try asking">
            {prompts.map(({ icon: Icon, title, question, color }) => (
              <button
                type="button"
                className="assistant-prompt"
                key={title}
                onClick={() => ask(question)}
                disabled={busy}
              >
                <span className={`quick-icon ${color}`}>
                  <Icon size={16} />
                </span>
                <span>{title}</span>
                <ChevronRight size={14} />
              </button>
            ))}
          </Card>

          <div className="assistant-privacy">
            <ShieldCheck size={20} />
            <div>
              <strong>Private by design</strong>
              <p>Campus records are strictly filtered by your role before Bloom sees them.</p>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
