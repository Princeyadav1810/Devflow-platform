 import { useState, useEffect, useRef } from "react";
import "./App.css";

const LANGUAGES = [
  { id: "python", name: "Python", icon: "🐍", default: `# Python Code\nprint("Hello from DevFlow!")\n\nfor i in range(5):\n    print(f"Step {i+1}: Running...")` },
  { id: "javascript", name: "JavaScript", icon: "⚡", default: `// JavaScript Code\nconsole.log("Hello from DevFlow!");\n\n["Build","Test","Deploy"].forEach((s,i) => {\n  console.log(\`Step \${i+1}: \${s} ✓\`);\n});` },
  { id: "bash", name: "Bash", icon: "🖥️", default: `#!/bin/bash\necho "Hello from DevFlow!"\n\nfor step in Build Test Deploy; do\n  echo "Running: $step..."\ndone\necho "Done!"` },
];

const SIDEBAR = [
  { icon: "⚡", label: "Dashboard", id: "dashboard" },
  { icon: "📝", label: "Editor", id: "editor" },
  { icon: "🐳", label: "Docker", id: "docker" },
  { icon: "🔄", label: "CI/CD", id: "cicd" },
  { icon: "📊", label: "Metrics", id: "metrics" },
  { icon: "🔐", label: "Secrets", id: "secrets" },
];

const CONTAINERS = [
  { name: "web-server", image: "nginx:latest", status: "running", port: "80:80", cpu: "12%", mem: "64MB" },
  { name: "app-backend", image: "node:18-alpine", status: "running", port: "3000:3000", cpu: "34%", mem: "128MB" },
  { name: "redis-cache", image: "redis:7", status: "running", port: "6379:6379", cpu: "4%", mem: "32MB" },
  { name: "postgres-db", image: "postgres:15", status: "stopped", port: "5432:5432", cpu: "0%", mem: "0MB" },
];

const PIPELINES = [
  { name: "main-deploy", branch: "main", status: "success", time: "2m 14s", ago: "5 min ago" },
  { name: "feature-auth", branch: "feat/auth", status: "running", time: "1m 02s", ago: "Running..." },
  { name: "hotfix-api", branch: "hotfix/v2.1", status: "failed", time: "0m 45s", ago: "1 hr ago" },
  { name: "staging-test", branch: "staging", status: "success", time: "3m 22s", ago: "2 hr ago" },
];

function Terminal({ lines }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [lines]);
  return (
    <div className="terminal" ref={ref}>
      {lines.map((l, i) => (
        <div key={i} className={`tline ${l.type}`}>
          {l.type === "input" && <span className="prompt">$ </span>}
          {l.text}
        </div>
      ))}
    </div>
  );
}

function MetricCard({ label, value, unit, color, trend }) {
  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={{ color }}>{value}<span className="metric-unit">{unit}</span></div>
      <div className={`metric-trend ${trend > 0 ? "up" : "down"}`}>{trend > 0 ? "↑" : "↓"} {Math.abs(trend)}% vs last hour</div>
      <div className="metric-bar"><div className="metric-fill" style={{ width: `${value}%`, background: color }} /></div>
    </div>
  );
}

export default function App() {
  const [nav, setNav] = useState("editor");
  const [lang, setLang] = useState(LANGUAGES[0]);
  const [code, setCode] = useState(LANGUAGES[0].default);
  const [running, setRunning] = useState(false);
  const [activeFile, setActiveFile] = useState("main.py");
  const [lines, setLines] = useState([
    { type: "system", text: "DevFlow Platform v1.0 ready." },
    { type: "system", text: "Backend: http://localhost:5000" },
    { type: "system", text: "─────────────────────────────" },
  ]);

  const FILES = ["main.py", "Dockerfile", "docker-compose.yml", "pipeline.yml", ".env"];

  const runCode = async () => {
    setRunning(true);
    const time = new Date().toLocaleTimeString();
    setLines(prev => [...prev,
      { type: "input", text: `run ${lang.id} (${time})` },
      { type: "info", text: `[${lang.icon}] Sending to backend...` }
    ]);
    try {
      const res = await fetch("http://localhost:5000/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: lang.id, code }),
      });
      const data = await res.json();
      if (data.stdout) {
        data.stdout.trim().split("\n").forEach(line => {
          setLines(prev => [...prev, { type: "output", text: line }]);
        });
      }
      if (data.stderr) {
        data.stderr.trim().split("\n").forEach(line => {
          setLines(prev => [...prev, { type: "error", text: line }]);
        });
      }
      setLines(prev => [...prev, {
        type: data.success ? "success" : "error",
        text: data.success ? "✓ Process exited with code 0" : `✗ Exit code: ${data.exit_code}`
      }]);
    } catch {
      setLines(prev => [...prev, { type: "error", text: "✗ Backend connect nahi hua. Flask server chalao!" }]);
    }
    setRunning(false);
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-left">
          <div className="logo"><span className="logo-icon">◈</span><span className="logo-text">DevFlow</span></div>
          <div className="project-badge">my-project <span className="branch">⎇ main</span></div>
        </div>
        <div className="topbar-center">
          <span className="pill green">● Live</span>
          <span className="pill blue" style={{marginLeft:8}}>3 Running</span>
          <span className="pill yellow" style={{marginLeft:8}}>1 Queued</span>
        </div>
        <div className="topbar-right">
          <button className="btn-deploy">🚀 Deploy</button>
          <div className="avatar">DV</div>
        </div>
      </header>

      <div className="layout">
        <nav className="sidebar">
          {SIDEBAR.map(s => (
            <button key={s.id} className={`nav-item ${nav === s.id ? "active" : ""}`} onClick={() => setNav(s.id)} title={s.label}>
              <span className="nav-icon">{s.icon}</span>
              <span className="nav-label">{s.label}</span>
            </button>
          ))}
        </nav>

        <main className="main">
          {nav === "editor" && (
            <div className="editor-layout">
              <div className="file-tree">
                <div className="tree-header">EXPLORER</div>
                <div className="tree-project">📁 my-project</div>
                {FILES.map(f => (
                  <div key={f} className={`tree-file ${activeFile === f ? "active" : ""}`} onClick={() => setActiveFile(f)}>
                    <span>{f.endsWith(".py")?"🐍":f.endsWith(".yml")?"⚙️":f==="Dockerfile"?"🐳":f===".env"?"🔐":"📄"}</span> {f}
                  </div>
                ))}
              </div>

              <div className="code-panel">
                <div className="editor-toolbar">
                  <div className="lang-tabs">
                    {LANGUAGES.map(l => (
                      <button key={l.id} className={`lang-tab ${lang.id===l.id?"active":""}`}
                        onClick={() => { setLang(l); setCode(l.default); }}>
                        {l.icon} {l.name}
                      </button>
                    ))}
                  </div>
                  <div style={{display:"flex",gap:8}}>
                    <button className="btn-clear" onClick={() => setLines([{type:"system",text:"Terminal cleared."}])}>Clear</button>
                    <button className={`btn-run ${running?"running":""}`} onClick={runCode} disabled={running}>
                      {running ? "⏳ Running..." : "▶ Run"}
                    </button>
                  </div>
                </div>

                <div className="editor-wrapper">
                  <div className="line-numbers">
                    {code.split("\n").map((_,i) => <div key={i} className="line-num">{i+1}</div>)}
                  </div>
                  <textarea className="code-editor" value={code} onChange={e => setCode(e.target.value)} spellCheck={false} />
                </div>

                <div className="terminal-panel">
                  <div className="terminal-header">
                    <span>⬡ Terminal</span>
                    <div className="term-dots"><span className="dot red"/><span className="dot yellow"/><span className="dot green"/></div>
                  </div>
                  <Terminal lines={lines} />
                </div>
              </div>
            </div>
          )}

          {nav === "dashboard" && (
            <div className="page-content">
              <h2 className="page-title">Dashboard</h2>
              <div className="metrics-grid">
                <MetricCard label="CPU Usage" value={67} unit="%" color="#00d4aa" trend={5} />
                <MetricCard label="Memory" value={45} unit="%" color="#7c6aff" trend={-3} />
                <MetricCard label="Disk I/O" value={82} unit="%" color="#ff6b6b" trend={12} />
                <MetricCard label="Network" value={38} unit="%" color="#ffd166" trend={-8} />
              </div>
              <h3 style={{color:"var(--text2)",fontFamily:"var(--font-mono)",fontSize:13,marginBottom:12}}>Recent Deployments</h3>
              <div className="deploy-list">
                {PIPELINES.map((p,i) => (
                  <div key={i} className="deploy-row">
                    <span className={`status-dot ${p.status}`}/>
                    <span className="deploy-name">{p.name}</span>
                    <span className="deploy-branch">⎇ {p.branch}</span>
                    <span className="deploy-time">{p.time}</span>
                    <span className="deploy-ago">{p.ago}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {nav === "docker" && (
            <div className="page-content">
              <div className="page-header">
                <h2 className="page-title">🐳 Docker Containers</h2>
                <button className="btn-deploy">+ New Container</button>
              </div>
              <div className="container-grid">
                {CONTAINERS.map((c,i) => (
                  <div key={i} className={`container-card ${c.status}`}>
                    <div className="container-top">
                      <span className="container-name">{c.name}</span>
                      <span className={`container-status ${c.status}`}>{c.status}</span>
                    </div>
                    <div className="container-image">🐳 {c.image}</div>
                    <div className="container-stats">
                      <span>🔌 {c.port}</span><span>⚡ {c.cpu}</span><span>🧠 {c.mem}</span>
                    </div>
                    <div className="container-actions">
                      {c.status==="running"
                        ? <button className="btn-stop">⏹ Stop</button>
                        : <button className="btn-start">▶ Start</button>}
                      <button className="btn-logs">📋 Logs</button>
                      <button className="btn-shell">⬡ Shell</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {nav === "cicd" && (
            <div className="page-content">
              <div className="page-header">
                <h2 className="page-title">🔄 CI/CD Pipelines</h2>
                <button className="btn-deploy">+ New Pipeline</button>
              </div>
              <div className="pipeline-list">
                {PIPELINES.map((p,i) => (
                  <div key={i} className={`pipeline-card ${p.status}`}>
                    <div className="pipeline-left">
                      <span className="p-status-icon">{p.status==="success"?"✅":p.status==="running"?"⏳":"❌"}</span>
                      <div><div className="p-name">{p.name}</div><div className="p-branch">⎇ {p.branch}</div></div>
                    </div>
                    <div className="pipeline-right">
                      <span className="p-time">⏱ {p.time}</span>
                      <span className="p-ago">{p.ago}</span>
                      <button className="btn-view">View Logs</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="pipeline-stages">
                <h3 style={{color:"var(--text2)",fontFamily:"var(--font-mono)",fontSize:13,marginBottom:20}}>Current: feature-auth</h3>
                <div className="stages">
                  {["Clone","Install","Lint","Test","Build","Deploy"].map((s,i) => (
                    <div key={s} className={`stage ${i<3?"done":i===3?"active":"pending"}`}>
                      <div className="stage-circle">{i<3?"✓":i===3?"⏳":i+1}</div>
                      <div className="stage-name">{s}</div>
                      {i<5 && <div className="stage-connector"/>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {nav === "metrics" && (
            <div className="page-content">
              <h2 className="page-title">📊 System Metrics</h2>
              <div className="metrics-grid">
                <MetricCard label="CPU Usage" value={67} unit="%" color="#00d4aa" trend={5} />
                <MetricCard label="Memory" value={45} unit="%" color="#7c6aff" trend={-3} />
                <MetricCard label="Disk I/O" value={82} unit="%" color="#ff6b6b" trend={12} />
                <MetricCard label="Network In" value={38} unit="%" color="#ffd166" trend={-8} />
                <MetricCard label="Requests/s" value={92} unit="%" color="#06d6a0" trend={18} />
                <MetricCard label="Error Rate" value={3} unit="%" color="#ef476f" trend={-2} />
              </div>
            </div>
          )}

          {nav === "secrets" && (
            <div className="page-content">
              <div className="page-header">
                <h2 className="page-title">🔐 Secrets Manager</h2>
                <button className="btn-deploy">+ Add Secret</button>
              </div>
              <div className="secrets-list">
                {["DATABASE_URL","REDIS_URL","JWT_SECRET","AWS_ACCESS_KEY","DOCKER_TOKEN","STRIPE_KEY"].map((key,i) => (
                  <div key={i} className="secret-row">
                    <span className="secret-key">🔑 {key}</span>
                    <span className="secret-value">••••••••••••••••</span>
                    <div className="secret-actions">
                      <button className="btn-reveal">👁 Reveal</button>
                      <button className="btn-copy">📋 Copy</button>
                      <button className="btn-delete">🗑</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}