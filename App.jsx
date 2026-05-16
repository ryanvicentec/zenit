import { supabase } from './supabase'
import { useState, useEffect, useRef } from "react";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

const COLORS = {
  bg: "#0f0f13",
  bgCard: "#16161d",
  bgInput: "#1e1e28",
  accent: "#7c6af7",
  accentLight: "#a89cf7",
  accentGlow: "rgba(124,106,247,0.15)",
  green: "#3dd68c",
  red: "#f7706a",
  amber: "#f7c26a",
  blue: "#6ab4f7",
  text: "#e8e6f0",
  textMuted: "#7a7890",
  textDim: "#4a4860",
  border: "rgba(255,255,255,0.06)",
  borderHover: "rgba(124,106,247,0.3)",
};

const INITIAL_TASKS = [
  { id: 1, title: "Lavar louça", category: "Casa", priority: "media", done: false, date: new Date().toISOString().split("T")[0], tag: "rotina" },
  { id: 2, title: "Estudar Cálculo", category: "Estudos", priority: "alta", done: false, date: new Date().toISOString().split("T")[0], tag: "faculdade" },
  { id: 3, title: "Pagar fatura do cartão", category: "Financeiro", priority: "alta", done: false, date: new Date().toISOString().split("T")[0], tag: "contas" },
  { id: 4, title: "Organizar guarda-roupa", category: "Casa", priority: "baixa", done: true, date: new Date().toISOString().split("T")[0], tag: "rotina" },
  { id: 5, title: "Fazer lição de Álgebra", category: "Estudos", priority: "media", done: false, date: new Date(Date.now() - 86400000).toISOString().split("T")[0], tag: "faculdade" },
];

const INITIAL_FINANCES = [
  { id: 1, type: "entrada", desc: "Salário", value: 3500, category: "Renda", date: "2025-05-01", paid: true },
  { id: 2, type: "saida", desc: "Aluguel", value: 900, category: "Contas fixas", date: "2025-05-05", paid: true },
  { id: 3, type: "saida", desc: "Supermercado", value: 420, category: "Alimentação", date: "2025-05-08", paid: true },
  { id: 4, type: "saida", desc: "Uber/transporte", value: 180, category: "Transporte", date: "2025-05-10", paid: true },
  { id: 5, type: "saida", desc: "Faculdade", value: 650, category: "Estudos", date: "2025-05-15", paid: false },
  { id: 6, type: "entrada", desc: "Freelance", value: 800, category: "Renda", date: "2025-05-12", paid: true },
  { id: 7, type: "saida", desc: "Netflix + Spotify", value: 65, category: "Lazer", date: "2025-05-20", paid: false },
  { id: 8, type: "saida", desc: "Academia", value: 120, category: "Saúde", date: "2025-05-20", paid: false },
];

const MONTHS = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const DAYS = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];

export default function ZenitApp() {
  const [tab, setTab] = useState("dashboard");
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [finances, setFinances] = useState(INITIAL_FINANCES);
  const [newTask, setNewTask] = useState({ title: "", category: "Casa", priority: "media", date: new Date().toISOString().split("T")[0], tag: "" });
  const [newFin, setNewFin] = useState({ type: "saida", desc: "", value: "", category: "Alimentação", date: new Date().toISOString().split("T")[0] });
  const [calMonth, setCalMonth] = useState(new Date());
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("Todas");
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showFinForm, setShowFinForm] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];

  const todayTasks = tasks.filter(t => t.date === todayStr);
  const doneTasks = tasks.filter(t => t.done);
  const pendingTasks = tasks.filter(t => !t.done && t.date >= todayStr);
  const lateTasks = tasks.filter(t => !t.done && t.date < todayStr);
  const productivity = tasks.length ? Math.round((doneTasks.length / tasks.length) * 100) : 0;

  const totalIn = finances.filter(f => f.type === "entrada" && f.paid).reduce((s, f) => s + f.value, 0);
  const totalOut = finances.filter(f => f.type === "saida" && f.paid).reduce((s, f) => s + f.value, 0);
  const balance = totalIn - totalOut;
  const pending = finances.filter(f => f.type === "saida" && !f.paid).reduce((s, f) => s + f.value, 0);

  const spendByCategory = finances.filter(f => f.type === "saida").reduce((acc, f) => {
    acc[f.category] = (acc[f.category] || 0) + f.value;
    return acc;
  }, {});
  const pieData = Object.entries(spendByCategory).map(([name, value]) => ({ name, value }));
  const pieColors = ["#7c6af7","#3dd68c","#f7706a","#f7c26a","#6ab4f7","#f76ab4","#6af7c2"];

  const monthlyData = [
    { mes: "Jan", entrada: 3800, saida: 2900 },
    { mes: "Fev", entrada: 3500, saida: 3100 },
    { mes: "Mar", entrada: 4200, saida: 2800 },
    { mes: "Abr", entrada: 3900, saida: 3300 },
    { mes: "Mai", entrada: totalIn, saida: totalOut },
  ];

  async function addTask() {
  if (!newTask.title.trim()) return
  const { data, error } = await supabase
    .from('tasks')
    .insert([{
      titulo: newTask.title,
      categoria: newTask.category,
      prioridade: newTask.priority,
      feita: false,
      data: newTask.date,
      tag: newTask.tag
    }])
    .select()
  if (!error) {
    setTasks([...tasks, data[0]])
    setNewTask({ title:'', category:'Casa', priority:'media', date: todayStr, tag:'' })
    setShowTaskForm(false)
  }
}

  function addFinance() {
    if (!newFin.desc.trim() || !newFin.value) return;
    setFinances([...finances, { ...newFin, id: Date.now(), value: parseFloat(newFin.value), paid: false }]);
    setNewFin({ type: "saida", desc: "", value: "", category: "Alimentação", date: todayStr });
    setShowFinForm(false);
  }

  function toggleTask(id) {
    setTasks(tasks.map(t => t.id === id ? { ...t, done: !t.done } : t));
  }

  function deleteTask(id) {
    setTasks(tasks.filter(t => t.id !== id));
  }

  function togglePaid(id) {
    setFinances(finances.map(f => f.id === id ? { ...f, paid: !f.paid } : f));
  }

  function deleteFinance(id) {
    setFinances(finances.filter(f => f.id !== id));
  }

  const filteredTasks = tasks.filter(t =>
    (filterCat === "Todas" || t.category === filterCat) &&
    t.title.toLowerCase().includes(search.toLowerCase())
  );

  // Calendar
  function getDaysInMonth(date) {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return { firstDay, daysInMonth, year, month };
  }

  const { firstDay, daysInMonth, year, month } = getDaysInMonth(calMonth);
  const calDays = [];
  for (let i = 0; i < firstDay; i++) calDays.push(null);
  for (let d = 1; d <= daysInMonth; d++) calDays.push(d);

  function getTasksForDay(d) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    return tasks.filter(t => t.date === dateStr);
  }

  const priorityColor = { alta: COLORS.red, media: COLORS.amber, baixa: COLORS.green };
  const priorityLabel = { alta: "Alta", media: "Média", baixa: "Baixa" };

  const tabs = [
    { id: "dashboard", icon: "⊞", label: "Dashboard" },
    { id: "tarefas", icon: "✓", label: "Tarefas" },
    { id: "calendario", icon: "◫", label: "Calendário" },
    { id: "financeiro", icon: "₿", label: "Financeiro" },
    { id: "metas", icon: "◎", label: "Metas" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: COLORS.bg, color: COLORS.text, fontFamily: "'Inter', 'SF Pro Display', system-ui, sans-serif", display: "flex" }}>
      {/* Sidebar */}
      <aside style={{
        width: sidebarOpen ? 220 : 64,
        background: COLORS.bgCard,
        borderRight: `1px solid ${COLORS.border}`,
        display: "flex", flexDirection: "column",
        transition: "width 0.3s ease",
        flexShrink: 0,
        position: "sticky", top: 0, height: "100vh",
        overflow: "hidden",
      }}>
        <div style={{ padding: "20px 16px", borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            background: `linear-gradient(135deg, ${COLORS.accent}, #a89cf7)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, fontWeight: 700, color: "#fff"
          }}>Z</div>
          {sidebarOpen && <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.5px", whiteSpace: "nowrap" }}>Zenit</span>}
        </div>

        <nav style={{ flex: 1, padding: "12px 8px" }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              width: "100%", display: "flex", alignItems: "center", gap: 12,
              padding: "10px 12px", borderRadius: 10, border: "none", cursor: "pointer",
              background: tab === t.id ? COLORS.accentGlow : "transparent",
              color: tab === t.id ? COLORS.accentLight : COLORS.textMuted,
              fontSize: 14, fontWeight: tab === t.id ? 600 : 400,
              marginBottom: 2, transition: "all 0.15s", textAlign: "left",
              borderLeft: tab === t.id ? `2px solid ${COLORS.accent}` : "2px solid transparent",
            }}>
              <span style={{ fontSize: 16, flexShrink: 0 }}>{t.icon}</span>
              {sidebarOpen && <span style={{ whiteSpace: "nowrap" }}>{t.label}</span>}
            </button>
          ))}
        </nav>

        <div style={{ padding: "12px 8px", borderTop: `1px solid ${COLORS.border}` }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{
            width: "100%", padding: "8px 12px", borderRadius: 10, border: "none",
            background: "transparent", color: COLORS.textMuted, cursor: "pointer", fontSize: 13,
          }}>
            {sidebarOpen ? "← Recolher" : "→"}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, overflowY: "auto", minWidth: 0 }}>
        {/* Header */}
        <header style={{
          padding: "20px 28px", borderBottom: `1px solid ${COLORS.border}`,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: COLORS.bgCard, position: "sticky", top: 0, zIndex: 10,
        }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>
              {tabs.find(t => t.id === tab)?.label}
            </h1>
            <p style={{ fontSize: 12, color: COLORS.textMuted, margin: "2px 0 0" }}>
              {today.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
            </p>
          </div>
          {tab === "tarefas" && (
            <div style={{ display: "flex", gap: 10 }}>
              <input
                placeholder="🔍 Buscar tarefas..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{
                  background: COLORS.bgInput, border: `1px solid ${COLORS.border}`,
                  borderRadius: 8, color: COLORS.text, padding: "8px 14px", fontSize: 13,
                  width: 200, outline: "none"
                }}
              />
              <button onClick={() => setShowTaskForm(!showTaskForm)} style={{
                background: COLORS.accent, border: "none", borderRadius: 8,
                color: "#fff", padding: "8px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer"
              }}>+ Nova Tarefa</button>
            </div>
          )}
          {tab === "financeiro" && (
            <button onClick={() => setShowFinForm(!showFinForm)} style={{
              background: COLORS.accent, border: "none", borderRadius: 8,
              color: "#fff", padding: "8px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer"
            }}>+ Novo Lançamento</button>
          )}
        </header>

        <div style={{ padding: "24px 28px" }}>

          {/* ===== DASHBOARD ===== */}
          {tab === "dashboard" && (
            <div>
              {/* Stats Row */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
                {[
                  { label: "Saldo atual", value: `R$ ${balance.toLocaleString("pt-BR")}`, icon: "💰", color: balance >= 0 ? COLORS.green : COLORS.red, sub: "este mês" },
                  { label: "Tarefas hoje", value: todayTasks.length, icon: "📋", color: COLORS.accentLight, sub: `${todayTasks.filter(t => t.done).length} concluídas` },
                  { label: "Produtividade", value: `${productivity}%`, icon: "⚡", color: COLORS.amber, sub: "esta semana" },
                  { label: "Atrasadas", value: lateTasks.length, icon: "⚠️", color: COLORS.red, sub: "tarefas pendentes" },
                ].map((s, i) => (
                  <div key={i} style={{
                    background: COLORS.bgCard, borderRadius: 14, padding: "18px 20px",
                    border: `1px solid ${COLORS.border}`,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <p style={{ fontSize: 11, color: COLORS.textMuted, margin: 0, textTransform: "uppercase", letterSpacing: "0.8px" }}>{s.label}</p>
                        <p style={{ fontSize: 26, fontWeight: 700, margin: "6px 0 4px", color: s.color }}>{s.value}</p>
                        <p style={{ fontSize: 11, color: COLORS.textDim, margin: 0 }}>{s.sub}</p>
                      </div>
                      <span style={{ fontSize: 22 }}>{s.icon}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Charts Row */}
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, marginBottom: 24 }}>
                <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: 20, border: `1px solid ${COLORS.border}` }}>
                  <p style={{ fontWeight: 600, fontSize: 14, margin: "0 0 16px" }}>Entradas vs Saídas</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={monthlyData}>
                      <XAxis dataKey="mes" tick={{ fill: COLORS.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: COLORS.textMuted, fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text }} />
                      <Bar dataKey="entrada" fill={COLORS.green} radius={[4, 4, 0, 0]} name="Entradas" />
                      <Bar dataKey="saida" fill={COLORS.accent} radius={[4, 4, 0, 0]} name="Saídas" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: 20, border: `1px solid ${COLORS.border}` }}>
                  <p style={{ fontWeight: 600, fontSize: 14, margin: "0 0 16px" }}>Gastos por categoria</p>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                        {pieData.map((_, i) => <Cell key={i} fill={pieColors[i % pieColors.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: COLORS.bgInput, border: "none", borderRadius: 8, color: COLORS.text }} formatter={(v) => `R$ ${v}`} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                    {pieData.map((d, i) => (
                      <span key={i} style={{ fontSize: 10, color: COLORS.textMuted, display: "flex", alignItems: "center", gap: 4 }}>
                        <span style={{ width: 8, height: 8, borderRadius: 2, background: pieColors[i % pieColors.length], display: "inline-block" }} />
                        {d.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tasks + Progress */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: 20, border: `1px solid ${COLORS.border}` }}>
                  <p style={{ fontWeight: 600, fontSize: 14, margin: "0 0 16px" }}>Tarefas de hoje</p>
                  {todayTasks.length === 0 ? (
                    <p style={{ color: COLORS.textDim, fontSize: 13 }}>Nenhuma tarefa para hoje 🎉</p>
                  ) : todayTasks.map(t => (
                    <div key={t.id} style={{
                      display: "flex", alignItems: "center", gap: 10, padding: "8px 0",
                      borderBottom: `1px solid ${COLORS.border}`
                    }}>
                      <div onClick={() => toggleTask(t.id)} style={{
                        width: 18, height: 18, borderRadius: 5, border: `2px solid ${t.done ? COLORS.green : COLORS.textDim}`,
                        background: t.done ? COLORS.green : "transparent", cursor: "pointer", flexShrink: 0,
                        display: "flex", alignItems: "center", justifyContent: "center"
                      }}>
                        {t.done && <span style={{ color: "#fff", fontSize: 10 }}>✓</span>}
                      </div>
                      <span style={{ fontSize: 13, textDecoration: t.done ? "line-through" : "none", color: t.done ? COLORS.textDim : COLORS.text, flex: 1 }}>{t.title}</span>
                      <span style={{ fontSize: 10, color: priorityColor[t.priority], background: `${priorityColor[t.priority]}20`, padding: "2px 7px", borderRadius: 20 }}>{priorityLabel[t.priority]}</span>
                    </div>
                  ))}
                </div>
                <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: 20, border: `1px solid ${COLORS.border}` }}>
                  <p style={{ fontWeight: 600, fontSize: 14, margin: "0 0 20px" }}>Produtividade semanal</p>
                  {[
                    { label: "Concluídas", val: doneTasks.length, total: tasks.length, color: COLORS.green },
                    { label: "Pendentes", val: pendingTasks.length, total: tasks.length, color: COLORS.amber },
                    { label: "Atrasadas", val: lateTasks.length, total: tasks.length, color: COLORS.red },
                  ].map((s, i) => (
                    <div key={i} style={{ marginBottom: 16 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 6 }}>
                        <span style={{ color: COLORS.textMuted }}>{s.label}</span>
                        <span style={{ color: s.color, fontWeight: 600 }}>{s.val} / {s.total}</span>
                      </div>
                      <div style={{ height: 6, background: `${COLORS.border}`, borderRadius: 3, overflow: "hidden" }}>
                        <div style={{
                          height: "100%", borderRadius: 3, background: s.color,
                          width: `${s.total ? (s.val / s.total * 100) : 0}%`, transition: "width 0.5s"
                        }} />
                      </div>
                    </div>
                  ))}
                  <div style={{ marginTop: 24, textAlign: "center" }}>
                    <div style={{ fontSize: 42, fontWeight: 800, color: COLORS.accent }}>{productivity}%</div>
                    <p style={{ fontSize: 12, color: COLORS.textMuted, margin: 0 }}>taxa de conclusão geral</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===== TAREFAS ===== */}
          {tab === "tarefas" && (
            <div>
              {showTaskForm && (
                <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: 20, marginBottom: 20, border: `1px solid ${COLORS.borderHover}` }}>
                  <p style={{ fontWeight: 600, margin: "0 0 16px" }}>Nova Tarefa</p>
                  <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
                    <input placeholder="Título da tarefa" value={newTask.title} onChange={e => setNewTask({ ...newTask, title: e.target.value })}
                      style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "8px 12px", fontSize: 13, outline: "none" }} />
                    <select value={newTask.category} onChange={e => setNewTask({ ...newTask, category: e.target.value })}
                      style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "8px 12px", fontSize: 13 }}>
                      {["Casa", "Estudos", "Financeiro", "Saúde", "Trabalho", "Lazer"].map(c => <option key={c}>{c}</option>)}
                    </select>
                    <select value={newTask.priority} onChange={e => setNewTask({ ...newTask, priority: e.target.value })}
                      style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "8px 12px", fontSize: 13 }}>
                      <option value="alta">Alta</option>
                      <option value="media">Média</option>
                      <option value="baixa">Baixa</option>
                    </select>
                    <input type="date" value={newTask.date} onChange={e => setNewTask({ ...newTask, date: e.target.value })}
                      style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "8px 12px", fontSize: 13 }} />
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <input placeholder="Tag (ex: rotina, projeto)" value={newTask.tag} onChange={e => setNewTask({ ...newTask, tag: e.target.value })}
                      style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "8px 12px", fontSize: 13, width: 200, outline: "none" }} />
                    <button onClick={addTask} style={{ background: COLORS.accent, border: "none", borderRadius: 8, color: "#fff", padding: "8px 20px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                      Adicionar
                    </button>
                    <button onClick={() => setShowTaskForm(false)} style={{ background: "transparent", border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.textMuted, padding: "8px 16px", fontSize: 13, cursor: "pointer" }}>
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {/* Filter categories */}
              <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
                {["Todas", "Casa", "Estudos", "Financeiro", "Saúde", "Trabalho", "Lazer"].map(c => (
                  <button key={c} onClick={() => setFilterCat(c)} style={{
                    padding: "6px 14px", borderRadius: 20, border: `1px solid ${filterCat === c ? COLORS.accent : COLORS.border}`,
                    background: filterCat === c ? COLORS.accentGlow : "transparent",
                    color: filterCat === c ? COLORS.accentLight : COLORS.textMuted,
                    fontSize: 12, cursor: "pointer", fontWeight: filterCat === c ? 600 : 400,
                  }}>{c}</button>
                ))}
              </div>

              {/* Late tasks */}
              {lateTasks.filter(t => filterCat === "Todas" || t.category === filterCat).length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <span style={{ fontSize: 12, color: COLORS.red, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.8px" }}>⚠ Atrasadas</span>
                  </div>
                  {lateTasks.filter(t => filterCat === "Todas" || t.category === filterCat).map(t => <TaskRow key={t.id} t={t} onToggle={toggleTask} onDelete={deleteTask} priorityColor={priorityColor} priorityLabel={priorityLabel} COLORS={COLORS} late={true} />)}
                </div>
              )}

              {/* Pending tasks */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 12, color: COLORS.textMuted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 12 }}>Pendentes</div>
                {filteredTasks.filter(t => !t.done && t.date >= todayStr).length === 0
                  ? <p style={{ color: COLORS.textDim, fontSize: 13 }}>Nenhuma tarefa pendente 🎉</p>
                  : filteredTasks.filter(t => !t.done && t.date >= todayStr).map(t => <TaskRow key={t.id} t={t} onToggle={toggleTask} onDelete={deleteTask} priorityColor={priorityColor} priorityLabel={priorityLabel} COLORS={COLORS} />)
                }
              </div>

              {/* Done tasks */}
              {filteredTasks.filter(t => t.done).length > 0 && (
                <div>
                  <div style={{ fontSize: 12, color: COLORS.textMuted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 12 }}>Concluídas</div>
                  {filteredTasks.filter(t => t.done).map(t => <TaskRow key={t.id} t={t} onToggle={toggleTask} onDelete={deleteTask} priorityColor={priorityColor} priorityLabel={priorityLabel} COLORS={COLORS} />)}
                </div>
              )}
            </div>
          )}

          {/* ===== CALENDÁRIO ===== */}
          {tab === "calendario" && (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
                <button onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))} style={{ background: COLORS.bgCard, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "6px 12px", cursor: "pointer" }}>‹</button>
                <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>{MONTHS[month]} {year}</h2>
                <button onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))} style={{ background: COLORS.bgCard, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "6px 12px", cursor: "pointer" }}>›</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
                {DAYS.map(d => (
                  <div key={d} style={{ textAlign: "center", fontSize: 11, color: COLORS.textMuted, fontWeight: 600, padding: "8px 0", letterSpacing: "0.5px" }}>{d}</div>
                ))}
                {calDays.map((d, i) => {
                  const dayTasks = d ? getTasksForDay(d) : [];
                  const dateStr = d ? `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` : "";
                  const isToday = dateStr === todayStr;
                  const hasLate = dayTasks.some(t => !t.done && dateStr < todayStr);
                  return (
                    <div key={i} style={{
                      minHeight: 80, background: d ? COLORS.bgCard : "transparent",
                      borderRadius: 10, padding: "8px 6px",
                      border: isToday ? `1.5px solid ${COLORS.accent}` : `1px solid ${d ? COLORS.border : "transparent"}`,
                    }}>
                      {d && (
                        <>
                          <div style={{
                            fontSize: 13, fontWeight: isToday ? 700 : 400,
                            color: isToday ? COLORS.accent : COLORS.text,
                            marginBottom: 4, textAlign: "right"
                          }}>{d}</div>
                          <div>
                            {dayTasks.slice(0, 3).map(t => (
                              <div key={t.id} style={{
                                fontSize: 10, padding: "2px 5px", borderRadius: 4, marginBottom: 2,
                                background: t.done ? `${COLORS.green}20` : hasLate ? `${COLORS.red}20` : `${COLORS.accent}20`,
                                color: t.done ? COLORS.green : hasLate ? COLORS.red : COLORS.accentLight,
                                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                              }}>{t.title}</div>
                            ))}
                            {dayTasks.length > 3 && <div style={{ fontSize: 9, color: COLORS.textDim, textAlign: "center" }}>+{dayTasks.length - 3}</div>}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ===== FINANCEIRO ===== */}
          {tab === "financeiro" && (
            <div>
              {/* Finance stats */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
                {[
                  { label: "Entradas", value: `R$ ${totalIn.toLocaleString("pt-BR")}`, color: COLORS.green },
                  { label: "Saídas", value: `R$ ${totalOut.toLocaleString("pt-BR")}`, color: COLORS.red },
                  { label: "Saldo", value: `R$ ${balance.toLocaleString("pt-BR")}`, color: balance >= 0 ? COLORS.green : COLORS.red },
                  { label: "Pendente", value: `R$ ${pending.toLocaleString("pt-BR")}`, color: COLORS.amber },
                ].map((s, i) => (
                  <div key={i} style={{ background: COLORS.bgCard, borderRadius: 14, padding: "16px 18px", border: `1px solid ${COLORS.border}` }}>
                    <p style={{ fontSize: 11, color: COLORS.textMuted, margin: "0 0 8px", textTransform: "uppercase", letterSpacing: "0.8px" }}>{s.label}</p>
                    <p style={{ fontSize: 22, fontWeight: 700, margin: 0, color: s.color }}>{s.value}</p>
                  </div>
                ))}
              </div>

              {showFinForm && (
                <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: 20, marginBottom: 20, border: `1px solid ${COLORS.borderHover}` }}>
                  <p style={{ fontWeight: 600, margin: "0 0 16px" }}>Novo Lançamento</p>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr 1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
                    <select value={newFin.type} onChange={e => setNewFin({ ...newFin, type: e.target.value })}
                      style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "8px 12px", fontSize: 13 }}>
                      <option value="entrada">Entrada</option>
                      <option value="saida">Saída</option>
                    </select>
                    <input placeholder="Descrição" value={newFin.desc} onChange={e => setNewFin({ ...newFin, desc: e.target.value })}
                      style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "8px 12px", fontSize: 13, outline: "none" }} />
                    <input placeholder="Valor (R$)" type="number" value={newFin.value} onChange={e => setNewFin({ ...newFin, value: e.target.value })}
                      style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "8px 12px", fontSize: 13, outline: "none" }} />
                    <select value={newFin.category} onChange={e => setNewFin({ ...newFin, category: e.target.value })}
                      style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "8px 12px", fontSize: 13 }}>
                      {["Alimentação", "Transporte", "Estudos", "Lazer", "Contas fixas", "Compras", "Saúde", "Renda", "Investimentos"].map(c => <option key={c}>{c}</option>)}
                    </select>
                    <input type="date" value={newFin.date} onChange={e => setNewFin({ ...newFin, date: e.target.value })}
                      style={{ background: COLORS.bgInput, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "8px 12px", fontSize: 13 }} />
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={addFinance} style={{ background: COLORS.accent, border: "none", borderRadius: 8, color: "#fff", padding: "8px 20px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Adicionar</button>
                    <button onClick={() => setShowFinForm(false)} style={{ background: "transparent", border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.textMuted, padding: "8px 16px", fontSize: 13, cursor: "pointer" }}>Cancelar</button>
                  </div>
                </div>
              )}

              <div style={{ background: COLORS.bgCard, borderRadius: 14, border: `1px solid ${COLORS.border}`, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      {["Descrição", "Categoria", "Data", "Valor", "Status", ""].map(h => (
                        <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: 11, color: COLORS.textMuted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.6px" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {finances.map(f => (
                      <tr key={f.id} style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                        <td style={{ padding: "12px 16px", fontSize: 13 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{
                              width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
                              background: f.type === "entrada" ? COLORS.green : COLORS.red
                            }} />
                            {f.desc}
                          </div>
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: 12, color: COLORS.textMuted }}>{f.category}</td>
                        <td style={{ padding: "12px 16px", fontSize: 12, color: COLORS.textMuted }}>{new Date(f.date + "T12:00").toLocaleDateString("pt-BR")}</td>
                        <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 600, color: f.type === "entrada" ? COLORS.green : COLORS.red }}>
                          {f.type === "entrada" ? "+" : "-"} R$ {f.value.toLocaleString("pt-BR")}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <button onClick={() => togglePaid(f.id)} style={{
                            fontSize: 11, padding: "3px 10px", borderRadius: 20, border: "none", cursor: "pointer",
                            background: f.paid ? `${COLORS.green}20` : `${COLORS.amber}20`,
                            color: f.paid ? COLORS.green : COLORS.amber, fontWeight: 600,
                          }}>{f.paid ? "Pago" : "Pendente"}</button>
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <button onClick={() => deleteFinance(f.id)} style={{ background: "transparent", border: "none", color: COLORS.textDim, cursor: "pointer", fontSize: 14 }}>×</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===== METAS ===== */}
          {tab === "metas" && (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                {/* Metas de rotina */}
                <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: 20, border: `1px solid ${COLORS.border}` }}>
                  <p style={{ fontWeight: 600, fontSize: 14, margin: "0 0 16px" }}>🎯 Metas semanais</p>
                  {[
                    { title: "Estudar 5 dias na semana", progress: 3, total: 5, color: COLORS.accent },
                    { title: "Lavar louça todos os dias", progress: 5, total: 7, color: COLORS.green },
                    { title: "Exercitar 3x na semana", progress: 2, total: 3, color: COLORS.amber },
                    { title: "Completar 10 tarefas", progress: doneTasks.length, total: 10, color: COLORS.blue },
                  ].map((m, i) => (
                    <div key={i} style={{ marginBottom: 18 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                        <span>{m.title}</span>
                        <span style={{ color: m.color, fontWeight: 600 }}>{Math.min(m.progress, m.total)}/{m.total}</span>
                      </div>
                      <div style={{ height: 8, background: COLORS.bgInput, borderRadius: 4, overflow: "hidden" }}>
                        <div style={{ height: "100%", borderRadius: 4, background: m.color, width: `${Math.min(m.progress / m.total * 100, 100)}%`, transition: "width 0.5s" }} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Metas financeiras */}
                <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: 20, border: `1px solid ${COLORS.border}` }}>
                  <p style={{ fontWeight: 600, fontSize: 14, margin: "0 0 16px" }}>💰 Metas financeiras</p>
                  {[
                    { title: "Economizar R$ 500 este mês", progress: balance, total: 500, color: COLORS.green },
                    { title: "Reduzir alimentação para R$ 400", progress: 420, total: 400, inverse: true, color: COLORS.amber },
                    { title: "Quitar dívida faculdade R$ 650", progress: 0, total: 650, color: COLORS.accent },
                    { title: "Fundo emergência R$ 2.000", progress: 380, total: 2000, color: COLORS.blue },
                  ].map((m, i) => {
                    const pct = Math.min(Math.max((m.inverse ? (m.total / m.progress) : (m.progress / m.total)) * 100, 0), 100);
                    const over = m.inverse && m.progress > m.total;
                    return (
                      <div key={i} style={{ marginBottom: 18 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                          <span>{m.title}</span>
                          <span style={{ color: over ? COLORS.red : m.color, fontWeight: 600 }}>
                            R$ {Math.min(m.progress, m.total).toLocaleString("pt-BR")} / R$ {m.total.toLocaleString("pt-BR")}
                          </span>
                        </div>
                        <div style={{ height: 8, background: COLORS.bgInput, borderRadius: 4, overflow: "hidden" }}>
                          <div style={{ height: "100%", borderRadius: 4, background: over ? COLORS.red : m.color, width: `${pct}%`, transition: "width 0.5s" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Streak */}
              <div style={{ background: COLORS.bgCard, borderRadius: 14, padding: 20, border: `1px solid ${COLORS.border}`, marginTop: 20 }}>
                <p style={{ fontWeight: 600, fontSize: 14, margin: "0 0 16px" }}>🔥 Sequência de produtividade</p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {Array.from({ length: 30 }, (_, i) => {
                    const active = Math.random() > 0.35;
                    return (
                      <div key={i} title={`Dia ${i + 1}`} style={{
                        width: 28, height: 28, borderRadius: 6,
                        background: active ? `${COLORS.accent}${Math.floor(40 + (i % 4) * 20).toString(16)}` : COLORS.bgInput,
                        border: `1px solid ${active ? COLORS.accent + "40" : COLORS.border}`,
                        cursor: "default"
                      }} />
                    );
                  })}
                </div>
                <p style={{ fontSize: 12, color: COLORS.textMuted, margin: "12px 0 0" }}>
                  Últimos 30 dias — quadrado colorido = dia produtivo
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function TaskRow({ t, onToggle, onDelete, priorityColor, priorityLabel, COLORS, late }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 12, padding: "12px 16px",
      background: COLORS.bgCard, borderRadius: 10, marginBottom: 8,
      border: `1px solid ${late ? COLORS.red + "30" : COLORS.border}`,
    }}>
      <div onClick={() => onToggle(t.id)} style={{
        width: 20, height: 20, borderRadius: 6, flexShrink: 0,
        border: `2px solid ${t.done ? COLORS.green : late ? COLORS.red : COLORS.textDim}`,
        background: t.done ? COLORS.green : "transparent", cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center"
      }}>
        {t.done && <span style={{ color: "#fff", fontSize: 11 }}>✓</span>}
      </div>
      <div style={{ flex: 1 }}>
        <span style={{ fontSize: 14, textDecoration: t.done ? "line-through" : "none", color: t.done ? COLORS.textDim : COLORS.text }}>{t.title}</span>
        {t.tag && <span style={{ fontSize: 11, marginLeft: 8, color: COLORS.textDim, background: COLORS.bgInput, padding: "1px 7px", borderRadius: 10 }}>#{t.tag}</span>}
      </div>
      <span style={{ fontSize: 11, color: COLORS.textDim }}>{new Date(t.date + "T12:00").toLocaleDateString("pt-BR")}</span>
      <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 10, background: COLORS.bgInput, color: COLORS.textMuted }}>{t.category}</span>
      <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 10, background: `${priorityColor[t.priority]}20`, color: priorityColor[t.priority] }}>{priorityLabel[t.priority]}</span>
      <button onClick={() => onDelete(t.id)} style={{ background: "transparent", border: "none", color: COLORS.textDim, cursor: "pointer", fontSize: 16, padding: "0 4px" }}>×</button>
    </div>
  );
}