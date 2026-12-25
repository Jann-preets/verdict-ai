import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  MessageSquare,
  Scale,
  History,
  Users,
  Play,
  Download,
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";

const API_BASE = "http://127.0.0.1:8000";

const SCENARIOS = [
  {
    label: "Architecture",
    text: "Should our startup migrate from a monolith to microservices before hitting 10k users?",
  },
  {
    label: "Pricing",
    text: "Should we launch a ₹499/month subscription tier instead of a free ad-supported model?",
  },
  {
    label: "AI Product",
    text: "Should our college campus app integrate an autonomous AI tutor with zero human moderation?",
  },
];

const PERSONAS = [
  {
    name: "CFO",
    title: "Chief Financial Officer",
    accent: "#e5b95c",
    focus: "Unit economics, runway, ROI, CAC/LTV, and opportunity cost.",
    style: "Challenges vague revenue claims and expensive engineering timelines.",
  },
  {
    name: "Tech Lead",
    title: "Principal Architect",
    accent: "#4fd1c5",
    focus: "Scalability, technical debt, security, reliability, and delivery effort.",
    style: "Pushes back on fragile architectures and unrealistic deadlines.",
  },
  {
    name: "Skeptical User",
    title: "Customer Advocate",
    accent: "#f67b6b",
    focus: "Real-world friction, pricing fairness, privacy, and usability.",
    style: "Calls out gimmicks that don't solve an actual user problem.",
  },
  {
    name: "Judge",
    title: "Board Chair & Arbitrator",
    accent: "#34d399",
    focus: "Cross-round evidence synthesis, minority dissent, and final decision.",
    style: "Delivers a decisive GO / NO-GO / CONDITIONAL GO brief with next steps.",
  },
];

export default function App() {
  const [view, setView] = useState("setup"); // setup | arena | verdict | history | personas
  const [topic, setTopic] = useState(SCENARIOS[0].text);
  const [evidence, setEvidence] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [status, setStatus] = useState("System ready");
  const [turns, setTurns] = useState([]);
  const [verdict, setVerdict] = useState(null);
  const [error, setError] = useState("");
  const [historyItems, setHistoryItems] = useState([]);

  const chartData = useMemo(() => {
    const r1 = { round: "Round 1" };
    const r2 = { round: "Round 2" };
    turns.forEach((t) => {
      if (t.round === 1) r1[t.agent] = t.confidence;
      if (t.round === 2) r2[t.agent] = t.confidence;
    });
    const rows = [];
    if (Object.keys(r1).length > 1) rows.push(r1);
    if (Object.keys(r2).length > 1) rows.push(r2);
    return rows;
  }, [turns]);

  async function loadHistory() {
    try {
      const res = await fetch(`${API_BASE}/api/debates`);
      if (res.ok) {
        const data = await res.json();
        setHistoryItems(data.debates || []);
      }
    } catch {
      // Backend may be offline during initial load
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function startDebate() {
    if (!topic.trim() || isRunning) return;
    setIsRunning(true);
    setError("");
    setTurns([]);
    setVerdict(null);
    setStatus("Convening boardroom...");
    setView("arena");

    try {
      const response = await fetch(`${API_BASE}/api/debate/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(),
          injected_evidence: evidence.trim() || null,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`Backend returned HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() || "";

        for (const chunk of chunks) {
          const line = chunk.trim();
          if (!line.startsWith("data:")) continue;
          const jsonStr = line.replace(/^data:\s*/, "");
          if (!jsonStr) continue;
          const event = JSON.parse(jsonStr);

          if (event.type === "status") {
            setStatus(event.message);
          } else if (event.type === "agent_turn") {
            setTurns((prev) => [...prev, event]);
          } else if (event.type === "verdict") {
            setVerdict(event);
          } else if (event.type === "done") {
            setStatus("Verdict delivered");
            loadHistory();
          }
        }
      }
    } catch (err) {
      setError(err.message || "Could not reach FastAPI backend on port 8000.");
      setStatus("Connection error");
    } finally {
      setIsRunning(false);
    }
  }

  function openArchivedSession(item) {
    setTopic(item.topic || "");
    setEvidence(item.injected_evidence || "");
    setTurns(item.turns || []);
    setVerdict(item.verdict || null);
    setError("");
    setStatus("Archived session loaded");
    setView(item.verdict ? "verdict" : "arena");
  }

  function exportBrief() {
    if (!verdict) return;
    const lines = [
      `# VERDICT — Executive Brief`,
      ``,
      `**Proposal:** ${topic}`,
      evidence.trim() ? `**Constraint / Evidence:** ${evidence.trim()}` : "",
      ``,
      `## Final Verdict: ${verdict.verdict} (${verdict.confidence}% Confidence)`,
      ``,
      verdict.executive_summary,
      ``,
      `### Minority Dissent`,
      `> ${verdict.minority_dissent}`,
      ``,
      `### Key Risks`,
      ...(verdict.key_risks || []).map((r) => `- ${r}`),
      ``,
      `### Recommended Next Steps`,
      ...(verdict.next_steps || []).map((s) => `- ${s}`),
      ``,
      `---`,
      `## Debate Transcript`,
      ...turns.map(
        (t) =>
          `\n### Round ${t.round} — ${t.agent} (${t.stance}, ${t.confidence}%)\n**${t.headline}**\n\n${t.argument}`
      ),
    ];

    const blob = new Blob([lines.filter((l) => l !== "").join("\n")], {
      type: "text/markdown",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "verdict-executive-brief.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  const r1Count = turns.filter((t) => t.round === 1).length;
  const r2Count = turns.filter((t) => t.round === 2).length;

  return (
    <div className="product-shell">
      <aside className="sidebar">
        <div>
          <div className="brand-block">
            <div className="brand-title serif">VERDICT</div>
            <div className="brand-sub">Deliberation Engine</div>
          </div>

          <button
            className="nav-new-btn"
            onClick={() => {
              setError("");
              setView("setup");
            }}
          >
            <Plus size={16} /> New Session
          </button>

          <nav className="nav-list">
            <button
              className={`nav-item ${view === "arena" ? "active" : ""}`}
              onClick={() => setView("arena")}
              disabled={turns.length === 0 && !isRunning}
            >
              <span className="nav-item-left">
                <MessageSquare size={16} /> Live Arena
              </span>
              {turns.length > 0 && <span className="nav-badge">{turns.length}/6</span>}
            </button>

            <button
              className={`nav-item ${view === "verdict" ? "active" : ""}`}
              onClick={() => setView("verdict")}
              disabled={!verdict}
            >
              <span className="nav-item-left">
                <Scale size={16} /> Executive Verdict
              </span>
              {verdict && <span className="nav-badge">{verdict.verdict}</span>}
            </button>

            <button
              className={`nav-item ${view === "history" ? "active" : ""}`}
              onClick={() => {
                loadHistory();
                setView("history");
              }}
            >
              <span className="nav-item-left">
                <History size={16} /> Session Archive
              </span>
              {historyItems.length > 0 && (
                <span className="nav-badge">{historyItems.length}</span>
              )}
            </button>

            <button
              className={`nav-item ${view === "personas" ? "active" : ""}`}
              onClick={() => setView("personas")}
            >
              <span className="nav-item-left">
                <Users size={16} /> Council Personas
              </span>
            </button>
          </nav>
        </div>

        <div className="sidebar-footer">
          <span className={`status-dot ${isRunning ? "pulsing" : ""}`} />
          <span>{status}</span>
        </div>
      </aside>

      <main className="main-area">
        {error && <div className="error-banner">{error}</div>}

        {view === "setup" && (
          <div className="setup-card">
            <div className="page-header" style={{ display: "block", textAlign: "center", marginBottom: 28 }}>
              <h1 className="page-title serif" style={{ fontSize: "2.35rem" }}>
                Convene your AI boardroom.
              </h1>
              <p className="page-subtitle">
                Pitch a business or technical decision. Four distinct AI personas will cross-examine it and deliver an executive verdict.
              </p>
            </div>

            <div className="panel">
              <label className="field-label">Proposal to Debate</label>
              <textarea
                className="input-area"
                rows={3}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Describe the decision you want the council to stress-test..."
              />

              <div className="scenario-grid">
                {SCENARIOS.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    className="scenario-card"
                    onClick={() => setTopic(s.text)}
                  >
                    <strong>{s.label}</strong>
                    {s.text}
                  </button>
                ))}
              </div>

              <label className="field-label">
                Optional: Round 2 Constraint / Evidence Injection
              </label>
              <input
                className="input-line"
                value={evidence}
                onChange={(e) => setEvidence(e.target.value)}
                placeholder="E.g., Our budget was cut by 40% and we must launch in 3 weeks..."
              />

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 22 }}>
                <button
                  className="btn-primary"
                  onClick={startDebate}
                  disabled={isRunning || !topic.trim()}
                >
                  <Play size={16} /> Convene Boardroom
                </button>
              </div>
            </div>
          </div>
        )}

        {view === "arena" && (
          <div>
            <div className="page-header">
              <div>
                <h1 className="page-title serif">Live Debate Arena</h1>
                <p className="page-subtitle">{topic}</p>
              </div>
              {verdict && (
                <button className="btn-primary" onClick={() => setView("verdict")}>
                  View Verdict <ArrowRight size={16} />
                </button>
              )}
            </div>

            <div className="stepper">
              <span className={`step-pill ${r1Count === 3 ? "done" : "active"}`}>
                1. Opening Statements ({r1Count}/3)
              </span>
              <span
                className={`step-pill ${
                  r2Count === 3 ? "done" : r1Count === 3 ? "active" : ""
                }`}
              >
                2. Cross-Examination ({r2Count}/3)
              </span>
              <span
                className={`step-pill ${
                  verdict ? "done" : r2Count === 3 ? "active" : ""
                }`}
              >
                3. Judge Verdict
              </span>
            </div>

            <div className="arena-grid">
              <div className="turns-list">
                <AnimatePresence>
                  {turns.map((turn, idx) => (
                    <motion.article
                      key={`${turn.round}-${turn.agent}-${idx}`}
                      className="turn-card"
                      style={{ "--accent": turn.accent }}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="turn-header">
                        <div>
                          <div className="agent-name">{turn.agent}</div>
                          <div className="agent-meta">
                            {turn.title} · Round {turn.round}
                          </div>
                        </div>
                        <div className="badge-row">
                          <span className={`stance-badge stance-${turn.stance}`}>
                            {turn.stance}
                          </span>
                          <span className="agent-meta">{turn.confidence}%</span>
                        </div>
                      </div>
                      <div className="turn-headline">{turn.headline}</div>
                      <p className="turn-argument">{turn.argument}</p>
                      {turn.target_agent && (
                        <div className="target-tag">
                          Challenging: {turn.target_agent}
                        </div>
                      )}
                      <div className="confidence-bar-wrap">
                        <div
                          className="confidence-bar-fill"
                          style={{
                            width: `${turn.confidence}%`,
                            background: turn.accent,
                          }}
                        />
                      </div>
                    </motion.article>
                  ))}
                </AnimatePresence>
              </div>

              <div className="sticky-panel">
                <div className="panel">
                  <div className="section-label">
                    <span>Consensus Trajectory</span>
                    <Sparkles size={14} />
                  </div>
                  <div style={{ width: "100%", height: 230 }}>
                    <ResponsiveContainer>
                      <LineChart data={chartData}>
                        <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                        <XAxis dataKey="round" stroke="#8b95a5" fontSize={12} />
                        <YAxis domain={[0, 100]} stroke="#8b95a5" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            background: "#141821",
                            border: "1px solid rgba(255,255,255,0.12)",
                            borderRadius: 10,
                            color: "#f5f2eb",
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Line type="monotone" dataKey="CFO" stroke="#e5b95c" strokeWidth={2.5} dot={{ r: 4 }} />
                        <Line type="monotone" dataKey="Tech Lead" stroke="#4fd1c5" strokeWidth={2.5} dot={{ r: 4 }} />
                        <Line type="monotone" dataKey="Skeptical User" stroke="#f67b6b" strokeWidth={2.5} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {evidence.trim() && (
                  <div className="panel" style={{ padding: 16 }}>
                    <div className="section-label" style={{ marginBottom: 6 }}>
                      Active Round 2 Constraint
                    </div>
                    <p style={{ fontSize: "0.84rem", color: "#d1d5db" }}>{evidence}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {view === "verdict" && verdict && (
          <div>
            <div className="page-header">
              <div>
                <h1 className="page-title serif">Executive Verdict Brief</h1>
                <p className="page-subtitle">{topic}</p>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn-secondary" onClick={() => setView("arena")}>
                  Review Transcript
                </button>
                <button className="btn-primary" onClick={exportBrief}>
                  <Download size={16} /> Export Brief (.md)
                </button>
              </div>
            </div>

            <div className="panel verdict-hero">
              <div className="verdict-kicker">Judge's Final Decision</div>
              <div className="verdict-big serif">
                {verdict.verdict}{" "}
                <span style={{ fontSize: "1.1rem", color: "#8b95a5", fontFamily: "Inter, sans-serif" }}>
                  · {verdict.confidence}% Confidence
                </span>
              </div>
              <p style={{ fontSize: "0.96rem", color: "#e5e7eb", maxWidth: 780 }}>
                {verdict.executive_summary}
              </p>

              {verdict.minority_dissent && (
                <div className="dissent-box">
                  <strong>Minority Dissent:</strong> {verdict.minority_dissent}
                </div>
              )}
            </div>

            <div className="verdict-two-col">
              <div className="panel">
                <div className="section-label">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <ShieldAlert size={14} /> Key Risks Identified
                  </span>
                </div>
                <ul className="clean-list">
                  {(verdict.key_risks || []).map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div className="panel">
                <div className="section-label">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <CheckCircle2 size={14} /> Recommended Next Steps
                  </span>
                </div>
                <ul className="clean-list">
                  {(verdict.next_steps || []).map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {view === "history" && (
          <div>
            <div className="page-header">
              <div>
                <h1 className="page-title serif">Session Archive</h1>
                <p className="page-subtitle">
                  Past multi-agent deliberations saved in MongoDB Atlas.
                </p>
              </div>
            </div>

            {historyItems.length === 0 ? (
              <div className="panel" style={{ textAlign: "center", padding: 48, color: "#8b95a5" }}>
                No archived sessions yet. Run a debate and it will automatically appear here.
              </div>
            ) : (
              <div className="archive-list">
                {historyItems.map((item, idx) => (
                  <button
                    key={idx}
                    className="archive-card"
                    onClick={() => openArchivedSession(item)}
                  >
                    <div>
                      <div style={{ fontWeight: 600, marginBottom: 4 }}>{item.topic}</div>
                      <div className="agent-meta">
                        {item.turns?.length || 0} statements ·{" "}
                        {item.created_at ? new Date(item.created_at).toLocaleString() : "Saved session"}
                      </div>
                    </div>
                    {item.verdict && (
                      <span className="nav-badge" style={{ fontSize: "0.78rem", padding: "5px 11px" }}>
                        {item.verdict.verdict}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {view === "personas" && (
          <div>
            <div className="page-header">
              <div>
                <h1 className="page-title serif">Council Personas</h1>
                <p className="page-subtitle">
                  Each agent runs an isolated system prompt engineered to prevent echo-chamber agreement.
                </p>
              </div>
            </div>

            <div className="personas-grid">
              {PERSONAS.map((p) => (
                <div
                  key={p.name}
                  className="panel persona-card"
                  style={{ "--accent": p.accent }}
                >
                  <div className="agent-name" style={{ fontSize: "1.15rem", marginBottom: 2 }}>
                    {p.name}
                  </div>
                  <div className="agent-meta" style={{ marginBottom: 14 }}>
                    {p.title}
                  </div>
                  <p style={{ fontSize: "0.88rem", color: "#e5e7eb", marginBottom: 8 }}>
                    <strong>Primary Lens:</strong> {p.focus}
                  </p>
                  <p style={{ fontSize: "0.84rem", color: "#9ca3af" }}>
                    {p.style}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}