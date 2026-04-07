import { useState, useEffect, useMemo, useCallback } from "react";

// ─── Persistent Storage Helper ───
const DB = {
  async get(key) {
    try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; } catch { return null; }
  },
  async set(key, val) {
    try { await window.storage.set(key, JSON.stringify(val)); } catch (e) { console.error("Storage error:", e); }
  },
  async list(prefix) {
    try { const r = await window.storage.list(prefix); return r?.keys || []; } catch { return []; }
  },
  async delete(key) {
    try { await window.storage.delete(key); } catch {}
  }
};

// ─── Constants ───
const WORK_CATEGORIES = [
  { id: "formation_cutting", name: "Formation Cutting", unit: "cum", icon: "⛏️", ratePerExcavator: 180 },
  { id: "surfacing", name: "Surfacing", unit: "sqm", icon: "🛤️", ratePerExcavator: 400 },
  { id: "permanent_works", name: "Permanent Works", unit: "cum", icon: "🏗️", ratePerExcavator: 60 },
  { id: "bridging", name: "Bridging", unit: "Rmt", icon: "🌉", ratePerExcavator: 8 },
  { id: "resurfacing", name: "Resurfacing", unit: "sqm", icon: "🔄", ratePerExcavator: 500 },
];

const EQUIPMENT_TYPES = [
  { id: "excavator", name: "Excavator", outputPerHour: 22.5, unit: "cum" },
  { id: "hrd", name: "HRD (Hydraulic Rock Drill)", outputPerHour: 15, unit: "cum" },
  { id: "dozer", name: "Dozer", outputPerHour: 30, unit: "cum" },
  { id: "loader", name: "Wheel Loader", outputPerHour: 25, unit: "cum" },
  { id: "roller", name: "Vibratory Roller", outputPerHour: 800, unit: "sqm" },
  { id: "hotmix", name: "Hot Mix Plant", outputPerHour: 12, unit: "MT" },
  { id: "tipper", name: "Tipper", outputPerHour: 40, unit: "cum" },
  { id: "batching", name: "Batching Plant", outputPerHour: 8, unit: "cum" },
  { id: "crane", name: "Crane", outputPerHour: 5, unit: "lifts" },
  { id: "paver", name: "Paver Finisher", outputPerHour: 600, unit: "sqm" },
];

const WEATHER_CONDITIONS = [
  "Clear", "Light Rain", "Heavy Rainfall", "Heavy Snowfall",
  "Landslide", "Road Blocked", "Fog/Low Visibility", "Extreme Cold"
];

const MONTHS = ["Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec","Jan","Feb","Mar"];

const DEMO_PROJECTS = [
  { id: "proj_beacon", name: "Project Beacon", road: "Tezpur-Tawang Road (NH-13)", zone: "Eastern", password: "beacon123", color: "#E85D3A" },
  { id: "proj_vijayak", name: "Project Vijayak", road: "Manali-Leh Highway", zone: "Northern", password: "vijayak123", color: "#3A7BE8" },
  { id: "proj_himank", name: "Project Himank", road: "Leh-Karakoram Road", zone: "Northern", password: "himank123", color: "#8B5CF6" },
  { id: "proj_pushpak", name: "Project Pushpak", road: "Rishikesh-Badrinath Road", zone: "Central", password: "pushpak123", color: "#10B981" },
  { id: "proj_sampark", name: "Project Sampark", road: "Jammu-Srinagar Highway", zone: "Western", password: "sampark123", color: "#F59E0B" },
];

const DGBR_CREDS = { username: "dgbr_hq", password: "dgbr2024" };

// ─── Seed Data Generator ───
function generateSeedData(projectId) {
  const entries = [];
  const today = new Date();
  for (let d = 0; d < 60; d++) {
    const date = new Date(today);
    date.setDate(date.getDate() - d);
    const dateStr = date.toISOString().split("T")[0];
    const isWeather = Math.random() < 0.15;
    const weather = isWeather ? WEATHER_CONDITIONS[Math.floor(Math.random() * WEATHER_CONDITIONS.length)] : "Clear";
    const workFactor = isWeather && weather !== "Clear" ? (Math.random() * 0.3 + 0.1) : (Math.random() * 0.3 + 0.7);

    const work = {};
    WORK_CATEGORIES.forEach(cat => {
      work[cat.id] = Math.round(cat.ratePerExcavator * (2 + Math.random() * 3) * workFactor);
    });

    const equipment = {};
    EQUIPMENT_TYPES.forEach(eq => {
      equipment[eq.id] = Math.floor(Math.random() * 5) + 1;
    });

    entries.push({
      date: dateStr,
      work,
      equipment,
      weather,
      remarks: isWeather && weather !== "Clear" ? `Work affected due to ${weather.toLowerCase()}. Limited operations.` : "",
      workingHours: isWeather && weather !== "Clear" ? Math.floor(Math.random() * 4 + 1) : 8,
    });
  }
  return entries;
}

function generateTargets(projectId) {
  const targets = {};
  WORK_CATEGORIES.forEach(cat => {
    targets[cat.id] = {
      monthly: Math.round(cat.ratePerExcavator * 3 * 25),
      annual: Math.round(cat.ratePerExcavator * 3 * 25 * 12 * 0.7),
    };
  });
  return targets;
}

// ─── Mini Chart Components ───
function BarChart({ data, labels, colors, height = 200, title }) {
  const max = Math.max(...data.map(d => Math.max(...(Array.isArray(d) ? d : [d]))), 1);
  const isGrouped = Array.isArray(data[0]);
  const barCount = labels.length;
  const groupWidth = 100 / barCount;

  return (
    <div style={{ marginBottom: 24 }}>
      {title && <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: "var(--text-secondary)", letterSpacing: 0.5, textTransform: "uppercase" }}>{title}</div>}
      <div style={{ display: "flex", alignItems: "flex-end", height, gap: 2, padding: "0 4px" }}>
        {labels.map((label, i) => {
          const vals = isGrouped ? data[i] : [data[i]];
          const barColors = isGrouped ? colors : [colors[i % colors.length]];
          return (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
              <div style={{ display: "flex", gap: 1, alignItems: "flex-end", height: height - 24, width: "100%" }}>
                {vals.map((v, j) => (
                  <div key={j} style={{
                    flex: 1,
                    height: `${(v / max) * 100}%`,
                    background: barColors[j % barColors.length],
                    borderRadius: "3px 3px 0 0",
                    minHeight: v > 0 ? 4 : 0,
                    transition: "height 0.6s ease",
                    position: "relative",
                  }}>
                    <div style={{ position: "absolute", top: -18, left: "50%", transform: "translateX(-50%)", fontSize: 9, color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                      {v > 0 ? v.toLocaleString() : ""}
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 10, color: "var(--text-muted)", textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 60 }}>{label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PieChart({ data, labels, colors, size = 180, title }) {
  const total = data.reduce((s, v) => s + v, 0) || 1;
  let cumAngle = 0;

  const slices = data.map((val, i) => {
    const angle = (val / total) * 360;
    const startAngle = cumAngle;
    cumAngle += angle;
    const midAngle = (startAngle + angle / 2) * Math.PI / 180;
    const r = size / 2 - 10;
    const x1 = size/2 + r * Math.cos((startAngle - 90) * Math.PI / 180);
    const y1 = size/2 + r * Math.sin((startAngle - 90) * Math.PI / 180);
    const x2 = size/2 + r * Math.cos((startAngle + angle - 90) * Math.PI / 180);
    const y2 = size/2 + r * Math.sin((startAngle + angle - 90) * Math.PI / 180);
    const largeArc = angle > 180 ? 1 : 0;
    const path = `M ${size/2} ${size/2} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    return { path, color: colors[i % colors.length], label: labels[i], val, pct: ((val/total)*100).toFixed(1), midAngle };
  });

  return (
    <div style={{ marginBottom: 16 }}>
      {title && <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: "var(--text-secondary)", letterSpacing: 0.5, textTransform: "uppercase" }}>{title}</div>}
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {slices.map((s, i) => (
            <path key={i} d={s.path} fill={s.color} stroke="var(--bg-primary)" strokeWidth="2" />
          ))}
          <circle cx={size/2} cy={size/2} r={size/5} fill="var(--bg-primary)" />
          <text x={size/2} y={size/2} textAnchor="middle" dy="0.35em" fill="var(--text-primary)" fontSize="14" fontWeight="700">{total.toLocaleString()}</text>
        </svg>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {slices.map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11 }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: s.color, flexShrink: 0 }} />
              <span style={{ color: "var(--text-secondary)" }}>{s.label}</span>
              <span style={{ color: "var(--text-muted)", marginLeft: 4 }}>{s.pct}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProgressGauge({ value, target, label, color, unit }) {
  const pct = Math.min((value / target) * 100, 100);
  const overTarget = value > target;
  return (
    <div style={{ background: "var(--bg-secondary)", borderRadius: 10, padding: "14px 16px", border: "1px solid var(--border-light)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)" }}>{label}</span>
        <span style={{ fontSize: 11, color: overTarget ? "#10B981" : "var(--text-muted)" }}>
          {value.toLocaleString()} / {target.toLocaleString()} {unit}
        </span>
      </div>
      <div style={{ height: 8, background: "var(--bg-tertiary)", borderRadius: 4, overflow: "hidden" }}>
        <div style={{
          height: "100%",
          width: `${pct}%`,
          background: overTarget ? "#10B981" : color,
          borderRadius: 4,
          transition: "width 0.8s ease",
        }} />
      </div>
      <div style={{ fontSize: 10, color: pct >= 100 ? "#10B981" : pct > 75 ? color : "#EF4444", marginTop: 4, fontWeight: 600 }}>
        {pct.toFixed(1)}% {pct >= 100 ? "✓ Target Met" : "of target"}
      </div>
    </div>
  );
}

// ─── CSS Variables ───
const cssVars = {
  "--bg-primary": "#0B0F1A",
  "--bg-secondary": "#111827",
  "--bg-tertiary": "#1F2937",
  "--bg-card": "#151C2C",
  "--border-light": "#1E293B",
  "--border-accent": "#334155",
  "--text-primary": "#F1F5F9",
  "--text-secondary": "#94A3B8",
  "--text-muted": "#64748B",
  "--accent-primary": "#E85D3A",
  "--accent-secondary": "#3A7BE8",
  "--accent-gold": "#F59E0B",
  "--accent-green": "#10B981",
  "--accent-purple": "#8B5CF6",
  "--danger": "#EF4444",
};

const CHART_COLORS = ["#E85D3A", "#3A7BE8", "#8B5CF6", "#10B981", "#F59E0B", "#EC4899", "#06B6D4", "#84CC16"];

// ─── Main App ───
export default function DGBRPortal() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allData, setAllData] = useState({});
  const [allTargets, setAllTargets] = useState({});
  const [allRoads, setAllRoads] = useState({});

  // Load data on mount
  useEffect(() => {
    (async () => {
      let data = await DB.get("dgbr_all_data");
      let targets = await DB.get("dgbr_all_targets");
      let roads = await DB.get("dgbr_all_roads");
      if (!data) {
        data = {};
        targets = {};
        roads = {};
        DEMO_PROJECTS.forEach(p => {
          data[p.id] = generateSeedData(p.id);
          targets[p.id] = generateTargets(p.id);
          roads[p.id] = [{ id: "road_main", name: p.road, length: Math.floor(Math.random() * 200 + 50) + " km" }];
        });
        await DB.set("dgbr_all_data", data);
        await DB.set("dgbr_all_targets", targets);
        await DB.set("dgbr_all_roads", roads);
      }
      setAllData(data);
      setAllTargets(targets || {});
      setAllRoads(roads || {});
      setLoading(false);
    })();
  }, []);

  const saveData = async (newData, newTargets, newRoads) => {
    setAllData(newData);
    if (newTargets) setAllTargets(newTargets);
    if (newRoads) setAllRoads(newRoads);
    await DB.set("dgbr_all_data", newData);
    if (newTargets) await DB.set("dgbr_all_targets", newTargets);
    if (newRoads) await DB.set("dgbr_all_roads", newRoads);
  };

  if (loading) return <LoadingScreen />;
  if (!user) return <LoginScreen onLogin={setUser} />;

  if (user.role === "dgbr") {
    return <DGBRDashboard user={user} allData={allData} allTargets={allTargets} allRoads={allRoads} onLogout={() => setUser(null)} />;
  }
  return <ProjectDashboard user={user} allData={allData} allTargets={allTargets} allRoads={allRoads} onSave={saveData} onLogout={() => setUser(null)} />;
}

// ─── Loading Screen ───
function LoadingScreen() {
  return (
    <div style={{ ...cssVars, background: "var(--bg-primary)", height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Outfit', sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🏔️</div>
        <div style={{ color: "var(--text-primary)", fontSize: 20, fontWeight: 700, letterSpacing: 2 }}>DGBR PORTAL</div>
        <div style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 8 }}>Initializing systems...</div>
        <div style={{ width: 200, height: 3, background: "var(--bg-tertiary)", borderRadius: 2, margin: "16px auto", overflow: "hidden" }}>
          <div style={{ height: "100%", background: "var(--accent-primary)", borderRadius: 2, animation: "loadbar 1.5s ease infinite", width: "40%" }} />
        </div>
        <style>{`@keyframes loadbar { 0% { transform: translateX(-100%); } 100% { transform: translateX(350%); } }`}</style>
      </div>
    </div>
  );
}

// ─── Login Screen ───
function LoginScreen({ onLogin }) {
  const [mode, setMode] = useState("project"); // "project" | "dgbr"
  const [selectedProject, setSelectedProject] = useState("");
  const [password, setPassword] = useState("");
  const [dgbrUser, setDgbrUser] = useState("");
  const [dgbrPass, setDgbrPass] = useState("");
  const [error, setError] = useState("");

  const handleProjectLogin = () => {
    const proj = DEMO_PROJECTS.find(p => p.id === selectedProject);
    if (!proj) { setError("Select a project"); return; }
    if (password !== proj.password) { setError("Invalid password"); return; }
    onLogin({ role: "project", projectId: proj.id, projectName: proj.name, color: proj.color });
  };

  const handleDGBRLogin = () => {
    if (dgbrUser === DGBR_CREDS.username && dgbrPass === DGBR_CREDS.password) {
      onLogin({ role: "dgbr", name: "DGBR Headquarters" });
    } else {
      setError("Invalid DGBR credentials");
    }
  };

  return (
    <div style={{ ...cssVars, background: "var(--bg-primary)", minHeight: "100vh", fontFamily: "'Outfit', sans-serif", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
      <div style={{ width: "100%", maxWidth: 440, background: "var(--bg-secondary)", borderRadius: 16, border: "1px solid var(--border-light)", overflow: "hidden" }}>
        {/* Header */}
        <div style={{ background: "linear-gradient(135deg, #E85D3A 0%, #B91C1C 100%)", padding: "32px 28px", textAlign: "center" }}>
          <div style={{ fontSize: 13, letterSpacing: 4, color: "rgba(255,255,255,0.7)", marginBottom: 4, fontWeight: 500 }}>DIRECTOR GENERAL</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#fff", letterSpacing: 1 }}>BORDER ROADS</div>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", marginTop: 8, letterSpacing: 1 }}>WORK MONITORING PORTAL</div>
          <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 6 }}>
            <span style={{ fontSize: 10, color: "rgba(255,255,255,0.5)" }}>🏔️ Connecting India's Frontiers</span>
          </div>
        </div>

        {/* Tab Switcher */}
        <div style={{ display: "flex", borderBottom: "1px solid var(--border-light)" }}>
          {[["project", "Project Login"], ["dgbr", "DGBR HQ Login"]].map(([key, label]) => (
            <button key={key} onClick={() => { setMode(key); setError(""); }} style={{
              flex: 1, padding: "14px 0", background: mode === key ? "var(--bg-tertiary)" : "transparent",
              color: mode === key ? "var(--text-primary)" : "var(--text-muted)", border: "none", cursor: "pointer",
              fontSize: 13, fontWeight: 600, letterSpacing: 0.5, fontFamily: "inherit",
              borderBottom: mode === key ? "2px solid var(--accent-primary)" : "2px solid transparent",
            }}>{label}</button>
          ))}
        </div>

        <div style={{ padding: "28px" }}>
          {mode === "project" ? (
            <>
              <label style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 600, letterSpacing: 0.5, display: "block", marginBottom: 6 }}>SELECT PROJECT</label>
              <select value={selectedProject} onChange={e => setSelectedProject(e.target.value)} style={{
                width: "100%", padding: "12px 14px", background: "var(--bg-tertiary)", border: "1px solid var(--border-accent)",
                borderRadius: 8, color: "var(--text-primary)", fontSize: 14, fontFamily: "inherit", marginBottom: 16, outline: "none",
              }}>
                <option value="">— Choose Project —</option>
                {DEMO_PROJECTS.map(p => <option key={p.id} value={p.id}>{p.name} — {p.road}</option>)}
              </select>

              <label style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 600, letterSpacing: 0.5, display: "block", marginBottom: 6 }}>PASSWORD</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter project password"
                onKeyDown={e => e.key === "Enter" && handleProjectLogin()}
                style={{
                  width: "100%", padding: "12px 14px", background: "var(--bg-tertiary)", border: "1px solid var(--border-accent)",
                  borderRadius: 8, color: "var(--text-primary)", fontSize: 14, fontFamily: "inherit", marginBottom: 20, outline: "none", boxSizing: "border-box",
                }} />

              <button onClick={handleProjectLogin} style={{
                width: "100%", padding: "14px", background: "linear-gradient(135deg, #E85D3A, #B91C1C)", color: "#fff",
                border: "none", borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", letterSpacing: 0.5,
              }}>Sign In to Project</button>
            </>
          ) : (
            <>
              <label style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 600, letterSpacing: 0.5, display: "block", marginBottom: 6 }}>USERNAME</label>
              <input value={dgbrUser} onChange={e => setDgbrUser(e.target.value)} placeholder="DGBR HQ Username"
                style={{
                  width: "100%", padding: "12px 14px", background: "var(--bg-tertiary)", border: "1px solid var(--border-accent)",
                  borderRadius: 8, color: "var(--text-primary)", fontSize: 14, fontFamily: "inherit", marginBottom: 16, outline: "none", boxSizing: "border-box",
                }} />
              <label style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 600, letterSpacing: 0.5, display: "block", marginBottom: 6 }}>PASSWORD</label>
              <input type="password" value={dgbrPass} onChange={e => setDgbrPass(e.target.value)} placeholder="DGBR HQ Password"
                onKeyDown={e => e.key === "Enter" && handleDGBRLogin()}
                style={{
                  width: "100%", padding: "12px 14px", background: "var(--bg-tertiary)", border: "1px solid var(--border-accent)",
                  borderRadius: 8, color: "var(--text-primary)", fontSize: 14, fontFamily: "inherit", marginBottom: 20, outline: "none", boxSizing: "border-box",
                }} />
              <button onClick={handleDGBRLogin} style={{
                width: "100%", padding: "14px", background: "linear-gradient(135deg, #3A7BE8, #1E40AF)", color: "#fff",
                border: "none", borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", letterSpacing: 0.5,
              }}>Sign In as DGBR HQ</button>
            </>
          )}

          {error && <div style={{ color: "var(--danger)", fontSize: 13, marginTop: 12, textAlign: "center" }}>{error}</div>}

          <div style={{ marginTop: 20, padding: "14px", background: "var(--bg-tertiary)", borderRadius: 8, fontSize: 11, color: "var(--text-muted)", lineHeight: 1.6 }}>
            <strong style={{ color: "var(--text-secondary)" }}>Demo Credentials:</strong><br/>
            Projects: Select any project, password = projectname123 (e.g. beacon123)<br/>
            DGBR HQ: dgbr_hq / dgbr2024
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Project Dashboard ───
function ProjectDashboard({ user, allData, allTargets, allRoads, onSave, onLogout }) {
  const [activeTab, setActiveTab] = useState("overview");
  const pid = user.projectId;
  const entries = allData[pid] || [];
  const targets = allTargets[pid] || {};
  const roads = allRoads[pid] || [];
  const project = DEMO_PROJECTS.find(p => p.id === pid);

  const today = new Date().toISOString().split("T")[0];
  const todayEntry = entries.find(e => e.date === today);

  // Daily entry form state
  const [formWork, setFormWork] = useState({});
  const [formEquipment, setFormEquipment] = useState({});
  const [formWeather, setFormWeather] = useState("Clear");
  const [formRemarks, setFormRemarks] = useState("");
  const [formHours, setFormHours] = useState(8);
  const [formDate, setFormDate] = useState(today);
  const [saved, setSaved] = useState(false);

  // Target editing
  const [editTargets, setEditTargets] = useState(null);

  // Road management
  const [newRoadName, setNewRoadName] = useState("");

  const equipmentOutput = useMemo(() => {
    const output = {};
    EQUIPMENT_TYPES.forEach(eq => {
      const count = formEquipment[eq.id] || 0;
      output[eq.id] = { count, dailyOutput: count * eq.outputPerHour * formHours, unit: eq.unit };
    });
    return output;
  }, [formEquipment, formHours]);

  const handleSaveEntry = async () => {
    const entry = {
      date: formDate,
      work: { ...formWork },
      equipment: { ...formEquipment },
      weather: formWeather,
      remarks: formRemarks,
      workingHours: formHours,
    };
    const newEntries = [...entries.filter(e => e.date !== formDate), entry].sort((a, b) => b.date.localeCompare(a.date));
    const newData = { ...allData, [pid]: newEntries };
    await onSave(newData, allTargets, allRoads);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleSaveTargets = async () => {
    const newTargets = { ...allTargets, [pid]: editTargets };
    await onSave(allData, newTargets, allRoads);
    setEditTargets(null);
  };

  const handleAddRoad = async () => {
    if (!newRoadName.trim()) return;
    const newRoads = { ...allRoads, [pid]: [...roads, { id: `road_${Date.now()}`, name: newRoadName.trim(), length: "" }] };
    await onSave(allData, allTargets, newRoads);
    setNewRoadName("");
  };

  // Stats
  const last30 = entries.filter(e => {
    const d = new Date(e.date);
    const ago = new Date(); ago.setDate(ago.getDate() - 30);
    return d >= ago;
  });

  const monthlyTotals = {};
  WORK_CATEGORIES.forEach(cat => {
    monthlyTotals[cat.id] = last30.reduce((s, e) => s + (e.work?.[cat.id] || 0), 0);
  });

  const tabs = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "entry", label: "Daily Entry", icon: "📝" },
    { id: "equipment", label: "Equipment", icon: "🚜" },
    { id: "targets", label: "Targets", icon: "🎯" },
    { id: "roads", label: "Roads", icon: "🛣️" },
    { id: "history", label: "History", icon: "📋" },
  ];

  return (
    <div style={{ ...cssVars, background: "var(--bg-primary)", minHeight: "100vh", fontFamily: "'Outfit', sans-serif", color: "var(--text-primary)" }}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />

      {/* Top Bar */}
      <div style={{ background: "var(--bg-secondary)", borderBottom: "1px solid var(--border-light)", padding: "12px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: user.color }} />
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{user.projectName}</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{project?.road}</div>
          </div>
        </div>
        <button onClick={onLogout} style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-accent)", color: "var(--text-secondary)", padding: "8px 16px", borderRadius: 6, cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>Logout</button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 0, overflowX: "auto", borderBottom: "1px solid var(--border-light)", background: "var(--bg-secondary)" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
            padding: "12px 18px", border: "none", background: activeTab === t.id ? "var(--bg-tertiary)" : "transparent",
            color: activeTab === t.id ? "var(--text-primary)" : "var(--text-muted)", cursor: "pointer", fontSize: 12,
            fontWeight: 600, whiteSpace: "nowrap", fontFamily: "inherit",
            borderBottom: activeTab === t.id ? `2px solid ${user.color}` : "2px solid transparent",
          }}>{t.icon} {t.label}</button>
        ))}
      </div>

      <div style={{ padding: 20, maxWidth: 1200, margin: "0 auto" }}>
        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20, color: "var(--text-primary)" }}>Monthly Progress Overview</h2>

            {/* Target Progress */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12, marginBottom: 28 }}>
              {WORK_CATEGORIES.map(cat => (
                <ProgressGauge key={cat.id} value={monthlyTotals[cat.id]} target={targets[cat.id]?.monthly || 1} label={`${cat.icon} ${cat.name}`} color={user.color} unit={cat.unit} />
              ))}
            </div>

            {/* Bar Chart of last 7 days */}
            <div style={{ background: "var(--bg-secondary)", borderRadius: 12, padding: 20, border: "1px solid var(--border-light)", marginBottom: 20 }}>
              <BarChart
                title="Last 7 Days — Formation Cutting (cum)"
                data={entries.slice(0, 7).reverse().map(e => e.work?.formation_cutting || 0)}
                labels={entries.slice(0, 7).reverse().map(e => e.date.slice(5))}
                colors={CHART_COLORS}
                height={160}
              />
            </div>

            {/* Pie Chart of work distribution */}
            <div style={{ background: "var(--bg-secondary)", borderRadius: 12, padding: 20, border: "1px solid var(--border-light)", marginBottom: 20 }}>
              <PieChart
                title="Work Distribution (Last 30 Days)"
                data={WORK_CATEGORIES.map(c => monthlyTotals[c.id])}
                labels={WORK_CATEGORIES.map(c => c.name)}
                colors={CHART_COLORS}
              />
            </div>

            {/* Weather Summary */}
            <div style={{ background: "var(--bg-secondary)", borderRadius: 12, padding: 20, border: "1px solid var(--border-light)" }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: "var(--text-secondary)", letterSpacing: 0.5, textTransform: "uppercase" }}>Weather Impact (Last 30 Days)</div>
              {(() => {
                const weatherDays = last30.filter(e => e.weather && e.weather !== "Clear");
                const clearDays = last30.length - weatherDays.length;
                return (
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                    <div style={{ background: "var(--bg-tertiary)", padding: "10px 16px", borderRadius: 8, fontSize: 13 }}>
                      <span style={{ color: "var(--accent-green)" }}>☀️ {clearDays}</span> <span style={{ color: "var(--text-muted)" }}>clear days</span>
                    </div>
                    <div style={{ background: "var(--bg-tertiary)", padding: "10px 16px", borderRadius: 8, fontSize: 13 }}>
                      <span style={{ color: "var(--danger)" }}>⚠️ {weatherDays.length}</span> <span style={{ color: "var(--text-muted)" }}>disrupted days</span>
                    </div>
                    {weatherDays.length > 0 && weatherDays.slice(0, 3).map((d, i) => (
                      <div key={i} style={{ background: "var(--bg-tertiary)", padding: "10px 16px", borderRadius: 8, fontSize: 11, color: "var(--text-muted)" }}>
                        {d.date.slice(5)}: {d.weather} — {d.remarks || "No details"}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* DAILY ENTRY TAB */}
        {activeTab === "entry" && (
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20 }}>Daily Work Entry</h2>
            <div style={{ background: "var(--bg-secondary)", borderRadius: 12, padding: 24, border: "1px solid var(--border-light)" }}>
              <div style={{ display: "flex", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
                <div>
                  <label style={labelStyle}>Date</label>
                  <input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Working Hours</label>
                  <input type="number" min={0} max={24} value={formHours} onChange={e => setFormHours(+e.target.value)} style={{ ...inputStyle, width: 80 }} />
                </div>
                <div>
                  <label style={labelStyle}>Weather Condition</label>
                  <select value={formWeather} onChange={e => setFormWeather(e.target.value)} style={inputStyle}>
                    {WEATHER_CONDITIONS.map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: "var(--accent-primary)" }}>Work Completed</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 20 }}>
                {WORK_CATEGORIES.map(cat => (
                  <div key={cat.id}>
                    <label style={labelStyle}>{cat.icon} {cat.name} ({cat.unit})</label>
                    <input type="number" min={0} value={formWork[cat.id] || ""} onChange={e => setFormWork({ ...formWork, [cat.id]: +e.target.value })}
                      placeholder="0" style={inputStyle} />
                  </div>
                ))}
              </div>

              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: "var(--accent-secondary)" }}>Equipment Deployed</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 20 }}>
                {EQUIPMENT_TYPES.map(eq => (
                  <div key={eq.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ flex: 1 }}>
                      <label style={labelStyle}>{eq.name}</label>
                      <input type="number" min={0} value={formEquipment[eq.id] || ""} onChange={e => setFormEquipment({ ...formEquipment, [eq.id]: +e.target.value })}
                        placeholder="0" style={inputStyle} />
                    </div>
                    {(formEquipment[eq.id] || 0) > 0 && (
                      <div style={{ fontSize: 10, color: "var(--accent-green)", fontFamily: "'JetBrains Mono', monospace", whiteSpace: "nowrap", paddingTop: 18 }}>
                        → {equipmentOutput[eq.id].dailyOutput.toLocaleString()} {eq.unit}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={labelStyle}>Remarks / Issues Faced</label>
                <textarea value={formRemarks} onChange={e => setFormRemarks(e.target.value)} rows={3}
                  placeholder="e.g. Heavy snowfall, landslide near KM 42, equipment breakdown..."
                  style={{ ...inputStyle, resize: "vertical" }} />
              </div>

              <button onClick={handleSaveEntry} style={{
                padding: "14px 32px", background: `linear-gradient(135deg, ${user.color}, ${user.color}dd)`, color: "#fff",
                border: "none", borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
              }}>
                {saved ? "✓ Saved!" : "Save Daily Entry"}
              </button>
            </div>
          </div>
        )}

        {/* EQUIPMENT TAB */}
        {activeTab === "equipment" && (
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Equipment Output Calculator</h2>
            <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 20 }}>Enter the number of each equipment type and working hours to auto-calculate daily output.</p>

            <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
              <div>
                <label style={labelStyle}>Working Hours per Day</label>
                <input type="number" min={1} max={24} value={formHours} onChange={e => setFormHours(+e.target.value)} style={{ ...inputStyle, width: 80 }} />
              </div>
            </div>

            <div style={{ background: "var(--bg-secondary)", borderRadius: 12, border: "1px solid var(--border-light)", overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "var(--bg-tertiary)" }}>
                    <th style={thStyle}>Equipment</th>
                    <th style={thStyle}>Count</th>
                    <th style={thStyle}>Output/Hr/Unit</th>
                    <th style={thStyle}>Hours</th>
                    <th style={thStyle}>Daily Output</th>
                  </tr>
                </thead>
                <tbody>
                  {EQUIPMENT_TYPES.map(eq => {
                    const count = formEquipment[eq.id] || 0;
                    const daily = count * eq.outputPerHour * formHours;
                    return (
                      <tr key={eq.id} style={{ borderBottom: "1px solid var(--border-light)" }}>
                        <td style={tdStyle}>{eq.name}</td>
                        <td style={tdStyle}>
                          <input type="number" min={0} value={count || ""} onChange={e => setFormEquipment({ ...formEquipment, [eq.id]: +e.target.value })}
                            style={{ ...inputStyle, width: 60, padding: "6px 8px", textAlign: "center" }} />
                        </td>
                        <td style={tdStyle}>{eq.outputPerHour} {eq.unit}</td>
                        <td style={tdStyle}>{formHours} hrs</td>
                        <td style={{ ...tdStyle, color: daily > 0 ? "var(--accent-green)" : "var(--text-muted)", fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                          {daily.toLocaleString()} {eq.unit}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TARGETS TAB */}
        {activeTab === "targets" && (
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20 }}>Targets — Monthly & Annual</h2>
            {!editTargets ? (
              <div>
                <div style={{ background: "var(--bg-secondary)", borderRadius: 12, border: "1px solid var(--border-light)", overflow: "hidden", marginBottom: 16 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ background: "var(--bg-tertiary)" }}>
                        <th style={thStyle}>Work Category</th>
                        <th style={thStyle}>Monthly Target</th>
                        <th style={thStyle}>Annual Target</th>
                        <th style={thStyle}>Monthly Achieved</th>
                        <th style={thStyle}>%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {WORK_CATEGORIES.map(cat => {
                        const mt = targets[cat.id]?.monthly || 0;
                        const pct = mt ? ((monthlyTotals[cat.id] / mt) * 100).toFixed(1) : 0;
                        return (
                          <tr key={cat.id} style={{ borderBottom: "1px solid var(--border-light)" }}>
                            <td style={tdStyle}>{cat.icon} {cat.name}</td>
                            <td style={tdStyle}>{(targets[cat.id]?.monthly || 0).toLocaleString()} {cat.unit}</td>
                            <td style={tdStyle}>{(targets[cat.id]?.annual || 0).toLocaleString()} {cat.unit}</td>
                            <td style={tdStyle}>{monthlyTotals[cat.id].toLocaleString()} {cat.unit}</td>
                            <td style={{ ...tdStyle, color: pct >= 100 ? "var(--accent-green)" : pct >= 75 ? "var(--accent-gold)" : "var(--danger)", fontWeight: 700 }}>{pct}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <button onClick={() => setEditTargets({ ...targets })} style={btnSecondary}>Edit Targets</button>
              </div>
            ) : (
              <div style={{ background: "var(--bg-secondary)", borderRadius: 12, padding: 24, border: "1px solid var(--border-light)" }}>
                {WORK_CATEGORIES.map(cat => (
                  <div key={cat.id} style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
                    <span style={{ width: 160, fontSize: 13, fontWeight: 600 }}>{cat.icon} {cat.name}</span>
                    <div>
                      <label style={{ ...labelStyle, fontSize: 10 }}>Monthly ({cat.unit})</label>
                      <input type="number" value={editTargets[cat.id]?.monthly || ""} onChange={e => setEditTargets({ ...editTargets, [cat.id]: { ...editTargets[cat.id], monthly: +e.target.value } })}
                        style={{ ...inputStyle, width: 120 }} />
                    </div>
                    <div>
                      <label style={{ ...labelStyle, fontSize: 10 }}>Annual ({cat.unit})</label>
                      <input type="number" value={editTargets[cat.id]?.annual || ""} onChange={e => setEditTargets({ ...editTargets, [cat.id]: { ...editTargets[cat.id], annual: +e.target.value } })}
                        style={{ ...inputStyle, width: 120 }} />
                    </div>
                  </div>
                ))}
                <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
                  <button onClick={handleSaveTargets} style={{ padding: "10px 24px", background: "var(--accent-green)", color: "#fff", border: "none", borderRadius: 6, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Save Targets</button>
                  <button onClick={() => setEditTargets(null)} style={btnSecondary}>Cancel</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ROADS TAB */}
        {activeTab === "roads" && (
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20 }}>Road Sections</h2>
            <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
              <input value={newRoadName} onChange={e => setNewRoadName(e.target.value)} placeholder="Add road name (e.g. NH-13 Km 45-80)" style={{ ...inputStyle, flex: 1 }} />
              <button onClick={handleAddRoad} style={{ padding: "10px 20px", background: user.color, color: "#fff", border: "none", borderRadius: 6, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Add Road</button>
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              {roads.map(r => (
                <div key={r.id} style={{ background: "var(--bg-secondary)", borderRadius: 8, padding: "14px 18px", border: "1px solid var(--border-light)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 600 }}>🛣️ {r.name}</span>
                  {r.length && <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{r.length}</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* HISTORY TAB */}
        {activeTab === "history" && (
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20 }}>Work History</h2>
            <div style={{ background: "var(--bg-secondary)", borderRadius: 12, border: "1px solid var(--border-light)", overflow: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 800 }}>
                <thead>
                  <tr style={{ background: "var(--bg-tertiary)" }}>
                    <th style={thStyle}>Date</th>
                    {WORK_CATEGORIES.map(c => <th key={c.id} style={thStyle}>{c.icon} {c.name}</th>)}
                    <th style={thStyle}>Weather</th>
                    <th style={thStyle}>Hrs</th>
                    <th style={thStyle}>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.slice(0, 30).map(e => (
                    <tr key={e.date} style={{ borderBottom: "1px solid var(--border-light)", background: e.weather !== "Clear" ? "rgba(239,68,68,0.05)" : "transparent" }}>
                      <td style={{ ...tdStyle, fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}>{e.date}</td>
                      {WORK_CATEGORIES.map(c => (
                        <td key={c.id} style={{ ...tdStyle, fontFamily: "'JetBrains Mono', monospace" }}>{(e.work?.[c.id] || 0).toLocaleString()}</td>
                      ))}
                      <td style={{ ...tdStyle, color: e.weather !== "Clear" ? "var(--danger)" : "var(--accent-green)", fontSize: 11 }}>{e.weather}</td>
                      <td style={tdStyle}>{e.workingHours}</td>
                      <td style={{ ...tdStyle, fontSize: 11, maxWidth: 200, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.remarks || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── DGBR HQ Dashboard ───
function DGBRDashboard({ user, allData, allTargets, allRoads, onLogout }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedProject, setSelectedProject] = useState(null);

  const tabs = [
    { id: "overview", label: "All Projects Overview", icon: "🏛️" },
    { id: "comparison", label: "Comparison", icon: "📊" },
    { id: "details", label: "Project Details", icon: "🔍" },
  ];

  // Aggregate stats
  const projectStats = DEMO_PROJECTS.map(proj => {
    const entries = allData[proj.id] || [];
    const targets = allTargets[proj.id] || {};
    const last30 = entries.filter(e => {
      const d = new Date(e.date);
      const ago = new Date(); ago.setDate(ago.getDate() - 30);
      return d >= ago;
    });
    const totals = {};
    WORK_CATEGORIES.forEach(cat => {
      totals[cat.id] = last30.reduce((s, e) => s + (e.work?.[cat.id] || 0), 0);
    });
    const weatherDays = last30.filter(e => e.weather && e.weather !== "Clear").length;
    const avgHours = last30.length ? (last30.reduce((s, e) => s + (e.workingHours || 0), 0) / last30.length).toFixed(1) : 0;
    return { ...proj, entries, targets, last30, totals, weatherDays, avgHours };
  });

  return (
    <div style={{ ...cssVars, background: "var(--bg-primary)", minHeight: "100vh", fontFamily: "'Outfit', sans-serif", color: "var(--text-primary)" }}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />

      {/* Top Bar */}
      <div style={{ background: "linear-gradient(135deg, #1E293B, #0F172A)", borderBottom: "1px solid var(--border-light)", padding: "14px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, zIndex: 100 }}>
        <div>
          <div style={{ fontSize: 11, letterSpacing: 3, color: "var(--accent-gold)", fontWeight: 600 }}>DIRECTOR GENERAL BORDER ROADS</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text-primary)" }}>HQ Command Dashboard</div>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div style={{ fontSize: 11, color: "var(--text-muted)", textAlign: "right" }}>
            {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </div>
          <button onClick={onLogout} style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-accent)", color: "var(--text-secondary)", padding: "8px 16px", borderRadius: 6, cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>Logout</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid var(--border-light)", background: "var(--bg-secondary)" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
            padding: "12px 20px", border: "none", background: activeTab === t.id ? "var(--bg-tertiary)" : "transparent",
            color: activeTab === t.id ? "var(--text-primary)" : "var(--text-muted)", cursor: "pointer", fontSize: 13,
            fontWeight: 600, whiteSpace: "nowrap", fontFamily: "inherit",
            borderBottom: activeTab === t.id ? "2px solid var(--accent-gold)" : "2px solid transparent",
          }}>{t.icon} {t.label}</button>
        ))}
      </div>

      <div style={{ padding: 24, maxWidth: 1400, margin: "0 auto" }}>
        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 24 }}>All Projects — Status at a Glance</h2>

            {/* Summary Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginBottom: 28 }}>
              {[
                { label: "Active Projects", value: DEMO_PROJECTS.length, color: "var(--accent-secondary)" },
                { label: "Total Entries (30d)", value: projectStats.reduce((s, p) => s + p.last30.length, 0), color: "var(--accent-green)" },
                { label: "Weather Disruptions", value: projectStats.reduce((s, p) => s + p.weatherDays, 0) + " days", color: "var(--danger)" },
                { label: "Avg Working Hrs", value: (projectStats.reduce((s, p) => s + +p.avgHours, 0) / projectStats.length).toFixed(1) + " hrs", color: "var(--accent-gold)" },
              ].map((card, i) => (
                <div key={i} style={{ background: "var(--bg-secondary)", borderRadius: 10, padding: 16, border: "1px solid var(--border-light)", textAlign: "center" }}>
                  <div style={{ fontSize: 24, fontWeight: 800, color: card.color, fontFamily: "'JetBrains Mono', monospace" }}>{card.value}</div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4, letterSpacing: 0.5 }}>{card.label}</div>
                </div>
              ))}
            </div>

            {/* Per-Project Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
              {projectStats.map(proj => {
                const totalWork = Object.values(proj.totals).reduce((s, v) => s + v, 0);
                return (
                  <div key={proj.id} style={{
                    background: "var(--bg-secondary)", borderRadius: 12, border: "1px solid var(--border-light)",
                    overflow: "hidden", cursor: "pointer", transition: "border-color 0.2s",
                  }} onClick={() => { setSelectedProject(proj.id); setActiveTab("details"); }}>
                    <div style={{ background: `linear-gradient(135deg, ${proj.color}22, transparent)`, padding: "16px 20px", borderBottom: "1px solid var(--border-light)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: proj.color }} />
                        <span style={{ fontSize: 15, fontWeight: 700 }}>{proj.name}</span>
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{proj.road} — {proj.zone} Zone</div>
                    </div>
                    <div style={{ padding: "16px 20px" }}>
                      {/* Mini progress bars */}
                      {WORK_CATEGORIES.map(cat => {
                        const val = proj.totals[cat.id];
                        const tgt = proj.targets[cat.id]?.monthly || 1;
                        const pct = Math.min((val / tgt) * 100, 100);
                        return (
                          <div key={cat.id} style={{ marginBottom: 8 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 3 }}>
                              <span style={{ color: "var(--text-secondary)" }}>{cat.icon} {cat.name}</span>
                              <span style={{ color: pct >= 100 ? "var(--accent-green)" : "var(--text-muted)", fontFamily: "'JetBrains Mono', monospace" }}>
                                {pct.toFixed(0)}%
                              </span>
                            </div>
                            <div style={{ height: 5, background: "var(--bg-tertiary)", borderRadius: 3 }}>
                              <div style={{ height: "100%", width: `${pct}%`, background: pct >= 100 ? "var(--accent-green)" : proj.color, borderRadius: 3, transition: "width 0.6s" }} />
                            </div>
                          </div>
                        );
                      })}
                      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontSize: 11, color: "var(--text-muted)" }}>
                        <span>⚠️ {proj.weatherDays} disrupted days</span>
                        <span>Avg {proj.avgHours} hrs/day</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* COMPARISON TAB */}
        {activeTab === "comparison" && (
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 24 }}>Project Comparison</h2>

            {/* Grouped Bar Charts per Category */}
            {WORK_CATEGORIES.map(cat => (
              <div key={cat.id} style={{ background: "var(--bg-secondary)", borderRadius: 12, padding: 20, border: "1px solid var(--border-light)", marginBottom: 16 }}>
                <BarChart
                  title={`${cat.icon} ${cat.name} — Monthly Achieved vs Target`}
                  data={projectStats.map(p => [p.totals[cat.id], p.targets[cat.id]?.monthly || 0])}
                  labels={projectStats.map(p => p.name.replace("Project ", ""))}
                  colors={["var(--accent-secondary)", "var(--bg-tertiary)"]}
                  height={180}
                />
                <div style={{ display: "flex", gap: 16, fontSize: 11, color: "var(--text-muted)", marginTop: 8 }}>
                  <span><span style={{ display: "inline-block", width: 10, height: 10, background: "var(--accent-secondary)", borderRadius: 2, marginRight: 4 }} />Achieved</span>
                  <span><span style={{ display: "inline-block", width: 10, height: 10, background: "var(--bg-tertiary)", borderRadius: 2, marginRight: 4 }} />Target</span>
                </div>
              </div>
            ))}

            {/* Pie: Overall work distribution */}
            <div style={{ background: "var(--bg-secondary)", borderRadius: 12, padding: 20, border: "1px solid var(--border-light)", marginBottom: 16 }}>
              <PieChart
                title="Total Work Output by Project (All Categories, 30 Days)"
                data={projectStats.map(p => Object.values(p.totals).reduce((s, v) => s + v, 0))}
                labels={projectStats.map(p => p.name.replace("Project ", ""))}
                colors={projectStats.map(p => p.color)}
                size={200}
              />
            </div>

            {/* Weather Disruption Comparison */}
            <div style={{ background: "var(--bg-secondary)", borderRadius: 12, padding: 20, border: "1px solid var(--border-light)" }}>
              <BarChart
                title="Weather Disrupted Days (Last 30 Days)"
                data={projectStats.map(p => p.weatherDays)}
                labels={projectStats.map(p => p.name.replace("Project ", ""))}
                colors={projectStats.map(p => p.color)}
                height={140}
              />
            </div>
          </div>
        )}

        {/* DETAILS TAB */}
        {activeTab === "details" && (
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 16 }}>Project Deep Dive</h2>
            <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
              {DEMO_PROJECTS.map(p => (
                <button key={p.id} onClick={() => setSelectedProject(p.id)} style={{
                  padding: "10px 18px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 600,
                  background: selectedProject === p.id ? p.color : "var(--bg-tertiary)",
                  color: selectedProject === p.id ? "#fff" : "var(--text-secondary)",
                  border: `1px solid ${selectedProject === p.id ? p.color : "var(--border-accent)"}`,
                }}>{p.name.replace("Project ", "")}</button>
              ))}
            </div>

            {selectedProject && (() => {
              const proj = projectStats.find(p => p.id === selectedProject);
              if (!proj) return null;
              const entries = proj.entries;
              const targets = proj.targets;
              const roads = allRoads[proj.id] || [];

              return (
                <div>
                  {/* Header */}
                  <div style={{ background: `linear-gradient(135deg, ${proj.color}15, transparent)`, borderRadius: 12, padding: 20, border: `1px solid ${proj.color}33`, marginBottom: 20 }}>
                    <div style={{ fontSize: 20, fontWeight: 800 }}>{proj.name}</div>
                    <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>{proj.road} — {proj.zone} Zone</div>
                    <div style={{ display: "flex", gap: 16, marginTop: 12, fontSize: 12, color: "var(--text-secondary)" }}>
                      <span>📊 {proj.last30.length} entries (30d)</span>
                      <span>⏱️ Avg {proj.avgHours} hrs/day</span>
                      <span>⚠️ {proj.weatherDays} disruptions</span>
                      <span>🛣️ {roads.length} road section(s)</span>
                    </div>
                  </div>

                  {/* Target Progress */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12, marginBottom: 20 }}>
                    {WORK_CATEGORIES.map(cat => (
                      <ProgressGauge key={cat.id} value={proj.totals[cat.id]} target={targets[cat.id]?.monthly || 1} label={`${cat.icon} ${cat.name}`} color={proj.color} unit={cat.unit} />
                    ))}
                  </div>

                  {/* 7-day Trend */}
                  <div style={{ background: "var(--bg-secondary)", borderRadius: 12, padding: 20, border: "1px solid var(--border-light)", marginBottom: 20 }}>
                    <BarChart
                      title="Last 7 Days — All Categories"
                      data={entries.slice(0, 7).reverse().map(e => WORK_CATEGORIES.map(c => e.work?.[c.id] || 0))}
                      labels={entries.slice(0, 7).reverse().map(e => e.date.slice(5))}
                      colors={CHART_COLORS}
                      height={180}
                    />
                    <div style={{ display: "flex", gap: 12, fontSize: 10, color: "var(--text-muted)", marginTop: 8, flexWrap: "wrap" }}>
                      {WORK_CATEGORIES.map((c, i) => (
                        <span key={c.id}><span style={{ display: "inline-block", width: 8, height: 8, background: CHART_COLORS[i], borderRadius: 2, marginRight: 4 }} />{c.name}</span>
                      ))}
                    </div>
                  </div>

                  {/* Work Distribution Pie */}
                  <div style={{ background: "var(--bg-secondary)", borderRadius: 12, padding: 20, border: "1px solid var(--border-light)", marginBottom: 20 }}>
                    <PieChart
                      title="Work Distribution (30 Days)"
                      data={WORK_CATEGORIES.map(c => proj.totals[c.id])}
                      labels={WORK_CATEGORIES.map(c => c.name)}
                      colors={CHART_COLORS}
                    />
                  </div>

                  {/* Recent Entries Table */}
                  <div style={{ background: "var(--bg-secondary)", borderRadius: 12, border: "1px solid var(--border-light)", overflow: "auto" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, padding: "14px 16px", color: "var(--text-secondary)", letterSpacing: 0.5, textTransform: "uppercase", borderBottom: "1px solid var(--border-light)" }}>Recent Entries</div>
                    <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
                      <thead>
                        <tr style={{ background: "var(--bg-tertiary)" }}>
                          <th style={thStyle}>Date</th>
                          {WORK_CATEGORIES.map(c => <th key={c.id} style={thStyle}>{c.icon}</th>)}
                          <th style={thStyle}>Weather</th>
                          <th style={thStyle}>Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        {entries.slice(0, 15).map(e => (
                          <tr key={e.date} style={{ borderBottom: "1px solid var(--border-light)", background: e.weather !== "Clear" ? "rgba(239,68,68,0.04)" : "transparent" }}>
                            <td style={{ ...tdStyle, fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}>{e.date}</td>
                            {WORK_CATEGORIES.map(c => (
                              <td key={c.id} style={{ ...tdStyle, fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}>{(e.work?.[c.id] || 0).toLocaleString()}</td>
                            ))}
                            <td style={{ ...tdStyle, color: e.weather !== "Clear" ? "var(--danger)" : "var(--accent-green)", fontSize: 11 }}>{e.weather}</td>
                            <td style={{ ...tdStyle, fontSize: 10, maxWidth: 180, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.remarks || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

            {!selectedProject && (
              <div style={{ textAlign: "center", padding: 40, color: "var(--text-muted)" }}>
                Select a project above to view detailed analytics
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Shared Styles ───
const labelStyle = { fontSize: 11, color: "var(--text-secondary)", fontWeight: 600, letterSpacing: 0.3, display: "block", marginBottom: 4 };
const inputStyle = {
  padding: "10px 12px", background: "var(--bg-tertiary)", border: "1px solid var(--border-accent)",
  borderRadius: 6, color: "var(--text-primary)", fontSize: 13, fontFamily: "'Outfit', sans-serif", outline: "none", width: "100%", boxSizing: "border-box",
};
const thStyle = { padding: "10px 12px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", letterSpacing: 0.3 };
const tdStyle = { padding: "10px 12px", fontSize: 13, color: "var(--text-primary)" };
const btnSecondary = { padding: "10px 20px", background: "var(--bg-tertiary)", border: "1px solid var(--border-accent)", color: "var(--text-secondary)", borderRadius: 6, cursor: "pointer", fontFamily: "'Outfit', sans-serif", fontSize: 13, fontWeight: 600 };
