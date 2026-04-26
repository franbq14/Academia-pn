import { useState, useEffect, useMemo } from "react";

// ── DATA ────────────────────────────────────────────────────────────────────

const SEMANAS_PLAN = [
  { semana: 1,  temas: [1, 5] },
  { semana: 2,  temas: [2, 3] },
  { semana: 3,  temas: [4, 6] },
  { semana: 4,  temas: [7, 9] },
  { semana: 5,  temas: [8] },
  { semana: 6,  temas: [10] },
  { semana: 7,  temas: [11, 12] },
  { semana: 8,  temas: [13, 15] },
  { semana: 9,  temas: [14, 18] },
  { semana: 10, temas: [16] },
  { semana: 11, temas: [17, 19, 20] },
  { semana: 12, temas: [21] },
  { semana: 13, temas: [22, 26] },
  { semana: 14, temas: [23] },
  { semana: 15, temas: [24, 25] },
  { semana: 16, temas: [27, 42] },
  { semana: 17, temas: [28, 29, 30, 31] },
  { semana: 18, temas: [32, 33, 34, 35] },
  { semana: 19, temas: [38, 39, 40, 41, 43, 44, 45] },
];

const REPASO_DIAS = [2, 4, 7, 14, 30];

const ALL_TEMAS = [...new Set(SEMANAS_PLAN.flatMap(s => s.temas))].sort((a,b)=>a-b);

const ESTADO_LABELS = ["No empezado", "En progreso", "Dominado"];
const ESTADO_COLORS = ["#3a3f5c", "#c97d2e", "#2ea87a"];
const TIPO_ESTUDIO = ["Lectura", "Active Recall", "Feynman", "Test", "Flashcards"];
const TIPO_TARJETA = ["Concepto", "Lista", "Trampa examen"];

function addDays(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function today() {
  return new Date().toISOString().split("T")[0];
}

function formatDate(str) {
  if (!str) return "";
  const [y, m, d] = str.split("-");
  return `${d}/${m}/${y}`;
}

function semanaDelTema(tema) {
  return SEMANAS_PLAN.find(s => s.temas.includes(tema))?.semana ?? "?";
}

// ── STORAGE ─────────────────────────────────────────────────────────────────

function useLS(key, init) {
  const [val, setVal] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init; }
    catch { return init; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(val)); }, [key, val]);
  return [val, setVal];
}

// ── ICONS ────────────────────────────────────────────────────────────────────

const Icon = ({ n, size = 16 }) => {
  const icons = {
    dashboard: "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z",
    calendar:  "M20 3h-1V1h-2v2H7V1H5v2H4c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 18H4V8h16v13z",
    test:      "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 14l-5-5 1.41-1.41L12 14.17l7.59-7.59L21 8l-9 9z",
    flash:     "M7 2v11h3v9l7-12h-4l4-8z",
    metrics:   "M5 9.2h3V19H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z",
    sim:       "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z",
    repaso:    "M12 6v3l4 4-4 4v3l-4-4 4-4-4-4zm0-6C6.48 0 2 4.48 2 10s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z",
    add:       "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
    trash:     "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z",
    check:     "M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z",
    warn:      "M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z",
    star:      "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d={icons[n] || icons.dashboard} />
    </svg>
  );
};

// ── MAIN APP ─────────────────────────────────────────────────────────────────

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [temas, setTemas] = useLS("pn_temas", () =>
    Object.fromEntries(ALL_TEMAS.map(t => [t, { estado: 0, fechaEstudio: null, repasos: [] }]))
  );
  const [diario, setDiario] = useLS("pn_diario", []);
  const [tests, setTests] = useLS("pn_tests", []);
  const [flashcards, setFlashcards] = useLS("pn_flash", []);
  const [simulacros, setSimulacros] = useLS("pn_sim", []);

  const marcarEstudiado = (tema) => {
    const fecha = today();
    setTemas(prev => ({
      ...prev,
      [tema]: {
        ...prev[tema],
        estado: prev[tema].estado < 2 ? prev[tema].estado + 1 : 2,
        fechaEstudio: prev[tema].fechaEstudio || fecha,
        repasos: prev[tema].fechaEstudio
          ? prev[tema].repasos
          : REPASO_DIAS.map(d => ({ dia: addDays(fecha, d), hecho: false })),
      }
    }));
  };

  const marcarRepaso = (tema, idx) => {
    setTemas(prev => {
      const repasos = [...prev[tema].repasos];
      repasos[idx] = { ...repasos[idx], hecho: !repasos[idx].hecho };
      return { ...prev, [tema]: { ...prev[tema], repasos } };
    });
  };

  const setEstado = (tema, estado) => {
    setTemas(prev => ({
      ...prev,
      [tema]: { ...prev[tema], estado }
    }));
  };

  // repasos de hoy
  const repasoHoy = useMemo(() => {
    const hoy = today();
    const lista = [];
    ALL_TEMAS.forEach(t => {
      const td = temas[t];
      if (!td?.repasos) return;
      td.repasos.forEach((r, i) => {
        if (!r.hecho && r.dia <= hoy) {
          lista.push({ tema: t, idx: i, dia: r.dia });
        }
      });
    });
    return lista;
  }, [temas]);

  const semanaActual = useMemo(() => {
    // calcula semana del plan según cuántos temas están en progreso/dominados
    const temasHechos = ALL_TEMAS.filter(t => temas[t]?.estado > 0).length;
    let acum = 0;
    for (const s of SEMANAS_PLAN) {
      acum += s.temas.length;
      if (acum > temasHechos) return s.semana;
    }
    return SEMANAS_PLAN.length;
  }, [temas]);

  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: "dashboard" },
    { id: "repasos",   label: "Repasos",   icon: "repaso" },
    { id: "diario",    label: "Estudio",    icon: "calendar" },
    { id: "tests",     label: "Tests",      icon: "test" },
    { id: "flash",     label: "Flashcards", icon: "flash" },
    { id: "metricas",  label: "Métricas",   icon: "metrics" },
    { id: "simulacros",label: "Simulacros", icon: "sim" },
  ];

  return (
    <div style={s.root}>
      <style>{css}</style>
      {/* SIDEBAR */}
      <nav style={s.sidebar}>
        <div style={s.logo}>
          <span style={s.logoIcon}>⚔</span>
          <div>
            <div style={s.logoTitle}>Academia PN</div>
            <div style={s.logoSub}>Escala Básica</div>
          </div>
        </div>
        <div style={s.navList}>
          {tabs.map(t => (
            <button
              key={t.id}
              style={{ ...s.navBtn, ...(tab === t.id ? s.navBtnActive : {}) }}
              onClick={() => setTab(t.id)}
            >
              <Icon n={t.icon} size={18} />
              <span>{t.label}</span>
              {t.id === "repasos" && repasoHoy.length > 0 && (
                <span style={s.badge}>{repasoHoy.length}</span>
              )}
            </button>
          ))}
        </div>
        <div style={s.sidebarFooter}>
          <div style={s.sidebarStat}>
            <span style={{ color: "#8b95c9" }}>Semana plan</span>
            <span style={{ color: "#e8ecff", fontWeight: 700 }}>{semanaActual}/19</span>
          </div>
          <div style={s.progressBar}>
            <div style={{ ...s.progressFill, width: `${(semanaActual/19)*100}%` }} />
          </div>
          <button
            style={s.btnReset}
            onClick={() => {
              if (window.confirm("⚠️ ¿Seguro que quieres borrar TODOS los datos? Esta acción no se puede deshacer.")) {
                ["pn_temas","pn_diario","pn_tests","pn_flash","pn_sim"].forEach(k => localStorage.removeItem(k));
                window.location.reload();
              }
            }}
          >
            🗑 Reiniciar datos
          </button>
        </div>
      </nav>

      {/* MAIN */}
      <main style={s.main}>
        {tab === "dashboard"  && <Dashboard temas={temas} marcarEstudiado={marcarEstudiado} setEstado={setEstado} repasoHoy={repasoHoy} semanaActual={semanaActual} diario={diario} tests={tests} />}
        {tab === "repasos"    && <Repasos temas={temas} repasoHoy={repasoHoy} marcarRepaso={marcarRepaso} />}
        {tab === "diario"     && <Diario diario={diario} setDiario={setDiario} />}
        {tab === "tests"      && <Tests tests={tests} setTests={setTests} />}
        {tab === "flash"      && <Flashcards flashcards={flashcards} setFlashcards={setFlashcards} />}
        {tab === "metricas"   && <Metricas temas={temas} tests={tests} diario={diario} />}
        {tab === "simulacros" && <Simulacros simulacros={simulacros} setSimulacros={setSimulacros} />}
      </main>
    </div>
  );
}

// ── DASHBOARD ────────────────────────────────────────────────────────────────

function Dashboard({ temas, marcarEstudiado, setEstado, repasoHoy, semanaActual, diario, tests }) {
  const semanaData = SEMANAS_PLAN.find(s => s.semana === semanaActual) || SEMANAS_PLAN[0];
  const dominados = ALL_TEMAS.filter(t => temas[t]?.estado === 2).length;
  const enProgreso = ALL_TEMAS.filter(t => temas[t]?.estado === 1).length;

  const ultimosDiarios = [...diario].reverse().slice(0, 3);
  const ultimosTests = [...tests].reverse().slice(0, 3);
  const horasTotal = diario.reduce((a, d) => a + (parseFloat(d.horas) || 0), 0);
  const mediaAciertos = tests.length
    ? Math.round(tests.reduce((a, t) => a + (parseFloat(t.pct) || 0), 0) / tests.length)
    : 0;

  return (
    <div>
      <PageHeader title="Dashboard" sub={`Hoy es ${formatDate(today())}`} />

      {/* KPIs */}
      <div style={s.grid4}>
        <KPI label="Temas dominados" val={dominados} total={ALL_TEMAS.length} color="#2ea87a" icon="check" />
        <KPI label="En progreso" val={enProgreso} total={ALL_TEMAS.length} color="#c97d2e" icon="star" />
        <KPI label="Repasos pendientes" val={repasoHoy.length} color="#e05050" icon="warn" />
        <KPI label="Horas totales" val={horasTotal.toFixed(1)} color="#6b7fe8" icon="calendar" />
      </div>

      {/* Semana actual */}
      <Section title={`Semana ${semanaActual} del Plan`} accent="#6b7fe8">
        <div style={s.temaGrid}>
          {semanaData.temas.map(t => (
            <TemaCard key={t} tema={t} data={temas[t]} onMark={() => marcarEstudiado(t)} onEstado={(e) => setEstado(t, e)} />
          ))}
        </div>
      </Section>

      {/* Vista completa de temas */}
      <Section title="Todos los temas" accent="#2ea87a">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {SEMANAS_PLAN.map(sem => (
            <div key={sem.semana} style={s.semanaGroup}>
              <div style={s.semanaLabel}>S{sem.semana}</div>
              <div style={{ display: "flex", gap: 4 }}>
                {sem.temas.map(t => (
                  <div
                    key={t}
                    title={`Tema ${t} — ${ESTADO_LABELS[temas[t]?.estado ?? 0]}`}
                    style={{
                      ...s.temaChip,
                      background: ESTADO_COLORS[temas[t]?.estado ?? 0],
                      border: semanaActual === sem.semana ? "2px solid #6b7fe8" : "2px solid transparent",
                    }}
                    onClick={() => marcarEstudiado(t)}
                  >
                    {t}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 12, fontSize: 12, color: "#8b95c9" }}>
          {ESTADO_LABELS.map((l, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: ESTADO_COLORS[i] }} />
              {l}
            </div>
          ))}
        </div>
      </Section>

      <div style={s.grid2}>
        <Section title="Últimas sesiones" accent="#c97d2e">
          {ultimosDiarios.length === 0 ? <Empty text="Sin registros" /> : ultimosDiarios.map((d, i) => (
            <div key={i} style={s.rowItem}>
              <span style={{ color: "#8b95c9", fontSize: 12 }}>{formatDate(d.fecha)}</span>
              <span>T{d.tema} · {d.tipo}</span>
              <span style={{ color: "#2ea87a" }}>{d.horas}h</span>
              <Stars n={d.dominio} />
            </div>
          ))}
        </Section>
        <Section title="Últimos tests" accent="#e05050">
          {ultimosTests.length === 0 ? <Empty text="Sin registros" /> : ultimosTests.map((t, i) => (
            <div key={i} style={s.rowItem}>
              <span style={{ color: "#8b95c9", fontSize: 12 }}>{formatDate(t.fecha)}</span>
              <span>T{t.tema}</span>
              <Pct val={t.pct} />
            </div>
          ))}
          {tests.length > 0 && (
            <div style={{ marginTop: 8, textAlign: "right", color: "#8b95c9", fontSize: 12 }}>
              Media global: <span style={{ color: "#e8ecff", fontWeight: 700 }}>{mediaAciertos}%</span>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}

function TemaCard({ tema, data, onMark, onEstado }) {
  const estado = data?.estado ?? 0;
  return (
    <div style={{ ...s.temaCard, borderColor: ESTADO_COLORS[estado] }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={s.temaNum}>Tema {tema}</span>
        <span style={{ ...s.estadoBadge, background: ESTADO_COLORS[estado] + "33", color: ESTADO_COLORS[estado] }}>
          {ESTADO_LABELS[estado]}
        </span>
      </div>
      {data?.fechaEstudio && (
        <div style={{ fontSize: 11, color: "#8b95c9", marginBottom: 6 }}>
          Estudiado: {formatDate(data.fechaEstudio)}
        </div>
      )}
      {data?.repasos?.length > 0 && (
        <div style={{ fontSize: 11, color: "#8b95c9", marginBottom: 8 }}>
          Próximo repaso: {data.repasos.find(r => !r.hecho)?.dia
            ? formatDate(data.repasos.find(r => !r.hecho).dia)
            : "✓ Completados"}
        </div>
      )}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {ESTADO_LABELS.map((l, i) => (
          <button
            key={i}
            style={{
              ...s.smallBtn,
              background: estado === i ? ESTADO_COLORS[i] : "transparent",
              color: estado === i ? "#0a0d1a" : ESTADO_COLORS[i],
              borderColor: ESTADO_COLORS[i],
            }}
            onClick={() => onEstado(i)}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── REPASOS ──────────────────────────────────────────────────────────────────

function Repasos({ temas, repasoHoy, marcarRepaso }) {
  const proximos = useMemo(() => {
    const hoy = today();
    const lista = [];
    ALL_TEMAS.forEach(t => {
      const td = temas[t];
      if (!td?.repasos) return;
      td.repasos.forEach((r, i) => {
        if (!r.hecho && r.dia > hoy) {
          lista.push({ tema: t, idx: i, dia: r.dia });
        }
      });
    });
    return lista.sort((a, b) => a.dia.localeCompare(b.dia)).slice(0, 15);
  }, [temas]);

  return (
    <div>
      <PageHeader title="Sistema de Repasos" sub="Ciclo espaciado: D2 · D4 · D7 · D14 · D30" />

      <Section title={`⚡ Pendientes hoy (${repasoHoy.length})`} accent="#e05050">
        {repasoHoy.length === 0 ? (
          <Empty text="¡Sin repasos pendientes hoy! 🎉" />
        ) : (
          repasoHoy.map(({ tema, idx, dia }) => (
            <div key={`${tema}-${idx}`} style={s.repasoRow}>
              <div>
                <span style={s.temaNum}>Tema {tema}</span>
                <span style={{ color: "#e05050", fontSize: 12, marginLeft: 8 }}>
                  Repaso #{idx + 1} (D{REPASO_DIAS[idx]}) · vencía {formatDate(dia)}
                </span>
              </div>
              <button style={s.btnGreen} onClick={() => marcarRepaso(tema, idx)}>
                ✓ Hecho
              </button>
            </div>
          ))
        )}
      </Section>

      <Section title="Próximos repasos programados" accent="#6b7fe8">
        {proximos.length === 0 ? (
          <Empty text="Sin repasos próximos programados" />
        ) : (
          proximos.map(({ tema, idx, dia }) => (
            <div key={`${tema}-${idx}`} style={s.repasoRow}>
              <div>
                <span style={s.temaNum}>Tema {tema}</span>
                <span style={{ color: "#8b95c9", fontSize: 12, marginLeft: 8 }}>
                  Repaso #{idx + 1} (D{REPASO_DIAS[idx]})
                </span>
              </div>
              <span style={{ color: "#6b7fe8", fontSize: 13, fontWeight: 600 }}>{formatDate(dia)}</span>
            </div>
          ))
        )}
      </Section>

      <Section title="Estado repasos por tema" accent="#2ea87a">
        <div style={{ overflowX: "auto" }}>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>Tema</th>
                <th style={s.th}>Semana</th>
                <th style={s.th}>Estudiado</th>
                {REPASO_DIAS.map(d => <th key={d} style={s.th}>D{d}</th>)}
              </tr>
            </thead>
            <tbody>
              {ALL_TEMAS.filter(t => temas[t]?.fechaEstudio).map(t => (
                <tr key={t} style={s.tr}>
                  <td style={s.td}><strong>T{t}</strong></td>
                  <td style={s.td}>S{semanaDelTema(t)}</td>
                  <td style={s.td}>{formatDate(temas[t].fechaEstudio)}</td>
                  {(temas[t].repasos || []).map((r, i) => (
                    <td key={i} style={s.td}>
                      <button
                        style={{ ...s.repasoChip, background: r.hecho ? "#2ea87a33" : "#3a3f5c", color: r.hecho ? "#2ea87a" : "#8b95c9" }}
                        onClick={() => marcarRepaso(t, i)}
                        title={formatDate(r.dia)}
                      >
                        {r.hecho ? "✓" : formatDate(r.dia)}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {ALL_TEMAS.filter(t => temas[t]?.fechaEstudio).length === 0 && (
            <Empty text="Marca temas como estudiados para ver su ciclo de repaso" />
          )}
        </div>
      </Section>
    </div>
  );
}

// ── DIARIO ───────────────────────────────────────────────────────────────────

function Diario({ diario, setDiario }) {
  const [form, setForm] = useState({ fecha: today(), tema: "", horas: "", tipo: "Active Recall", dominio: 3, notas: "" });
  const [open, setOpen] = useState(false);

  const save = () => {
    if (!form.tema || !form.horas) return;
    setDiario(prev => [...prev, { ...form, id: Date.now() }]);
    setForm({ fecha: today(), tema: "", horas: "", tipo: "Active Recall", dominio: 3, notas: "" });
    setOpen(false);
  };

  const del = (id) => setDiario(prev => prev.filter(d => d.id !== id));

  return (
    <div>
      <PageHeader title="Tracker de Estudio Diario" sub="Registra cada sesión para detectar patrones" />

      <div style={{ marginBottom: 16 }}>
        <button style={s.btnPrimary} onClick={() => setOpen(!open)}>
          <Icon n="add" size={16} /> Nueva sesión
        </button>
      </div>

      {open && (
        <Section title="Registrar sesión" accent="#6b7fe8">
          <div style={s.formGrid}>
            <Field label="Fecha">
              <input style={s.input} type="date" value={form.fecha} onChange={e => setForm({...form, fecha: e.target.value})} />
            </Field>
            <Field label="Tema (número)">
              <select style={s.input} value={form.tema} onChange={e => setForm({...form, tema: e.target.value})}>
                <option value="">— elige —</option>
                {ALL_TEMAS.map(t => <option key={t} value={t}>Tema {t}</option>)}
              </select>
            </Field>
            <Field label="Horas">
              <input style={s.input} type="number" step="0.25" min="0.25" max="10" value={form.horas} onChange={e => setForm({...form, horas: e.target.value})} />
            </Field>
            <Field label="Tipo de estudio">
              <select style={s.input} value={form.tipo} onChange={e => setForm({...form, tipo: e.target.value})}>
                {TIPO_ESTUDIO.map(t => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label={`Dominio (${form.dominio}/5)`}>
              <input style={s.input} type="range" min="1" max="5" value={form.dominio} onChange={e => setForm({...form, dominio: +e.target.value})} />
            </Field>
            <Field label="Notas">
              <input style={s.input} type="text" placeholder="Puntos clave, dudas..." value={form.notas} onChange={e => setForm({...form, notas: e.target.value})} />
            </Field>
          </div>
          <button style={{ ...s.btnPrimary, marginTop: 12 }} onClick={save}>Guardar</button>
        </Section>
      )}

      <Section title={`Historial (${diario.length} sesiones)`} accent="#c97d2e">
        {diario.length === 0 ? <Empty text="Sin sesiones registradas" /> : (
          <div style={{ overflowX: "auto" }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Fecha</th>
                  <th style={s.th}>Tema</th>
                  <th style={s.th}>Horas</th>
                  <th style={s.th}>Tipo</th>
                  <th style={s.th}>Dominio</th>
                  <th style={s.th}>Notas</th>
                  <th style={s.th}></th>
                </tr>
              </thead>
              <tbody>
                {[...diario].reverse().map(d => (
                  <tr key={d.id} style={s.tr}>
                    <td style={s.td}>{formatDate(d.fecha)}</td>
                    <td style={s.td}><strong>T{d.tema}</strong></td>
                    <td style={s.td}>{d.horas}h</td>
                    <td style={s.td}><span style={s.tag}>{d.tipo}</span></td>
                    <td style={s.td}><Stars n={d.dominio} /></td>
                    <td style={{ ...s.td, color: "#8b95c9", fontSize: 12 }}>{d.notas}</td>
                    <td style={s.td}>
                      <button style={s.btnDel} onClick={() => del(d.id)}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}

// ── TESTS ────────────────────────────────────────────────────────────────────

function Tests({ tests, setTests }) {
  const [form, setForm] = useState({ fecha: today(), tema: "", nPreguntas: "", aciertos: "", erroresClave: "" });
  const [open, setOpen] = useState(false);

  const fallos = () => Math.max(0, (parseInt(form.nPreguntas) || 0) - (parseInt(form.aciertos) || 0));
  const pct = () => form.nPreguntas && form.aciertos
    ? Math.round((parseInt(form.aciertos) / parseInt(form.nPreguntas)) * 100)
    : 0;

  const save = () => {
    if (!form.tema || !form.nPreguntas || form.aciertos === "") return;
    setTests(prev => [...prev, { ...form, fallos: fallos(), pct: pct(), id: Date.now() }]);
    setForm({ fecha: today(), tema: "", nPreguntas: "", aciertos: "", erroresClave: "" });
    setOpen(false);
  };

  const del = (id) => setTests(prev => prev.filter(t => t.id !== id));

  return (
    <div>
      <PageHeader title="Tracker de Tests" sub="Registra cada test para identificar puntos débiles" />

      <button style={s.btnPrimary} onClick={() => setOpen(!open)}>
        <Icon n="add" size={16} /> Nuevo test
      </button>

      {open && (
        <Section title="Registrar test" accent="#e05050" style={{ marginTop: 16 }}>
          <div style={s.formGrid}>
            <Field label="Fecha">
              <input style={s.input} type="date" value={form.fecha} onChange={e => setForm({...form, fecha: e.target.value})} />
            </Field>
            <Field label="Tema">
              <select style={s.input} value={form.tema} onChange={e => setForm({...form, tema: e.target.value})}>
                <option value="">— elige —</option>
                {ALL_TEMAS.map(t => <option key={t} value={t}>Tema {t}</option>)}
                <option value="simulacro">Simulacro global</option>
              </select>
            </Field>
            <Field label="Nº preguntas">
              <input style={s.input} type="number" min="1" value={form.nPreguntas} onChange={e => setForm({...form, nPreguntas: e.target.value})} />
            </Field>
            <Field label="Aciertos">
              <input style={s.input} type="number" min="0" value={form.aciertos} onChange={e => setForm({...form, aciertos: e.target.value})} />
            </Field>
            <Field label="Fallos (auto)">
              <div style={{ ...s.input, color: "#e05050", background: "#1e223a" }}>{fallos()}</div>
            </Field>
            <Field label="% acierto (auto)">
              <div style={{ ...s.input, color: pct() >= 70 ? "#2ea87a" : "#e05050", background: "#1e223a", fontWeight: 700 }}>{pct()}%</div>
            </Field>
            <Field label="Errores clave" style={{ gridColumn: "1 / -1" }}>
              <input style={s.input} type="text" placeholder="Qué fallaste, por qué..." value={form.erroresClave} onChange={e => setForm({...form, erroresClave: e.target.value})} />
            </Field>
          </div>
          <button style={{ ...s.btnPrimary, marginTop: 12 }} onClick={save}>Guardar</button>
        </Section>
      )}

      <div style={{ marginTop: 16 }}>
        <Section title={`Historial de tests (${tests.length})`} accent="#6b7fe8">
          {tests.length === 0 ? <Empty text="Sin tests registrados" /> : (
            <div style={{ overflowX: "auto" }}>
              <table style={s.table}>
                <thead>
                  <tr>
                    <th style={s.th}>Fecha</th>
                    <th style={s.th}>Tema</th>
                    <th style={s.th}>Pregs</th>
                    <th style={s.th}>✓</th>
                    <th style={s.th}>✗</th>
                    <th style={s.th}>%</th>
                    <th style={s.th}>Errores clave</th>
                    <th style={s.th}></th>
                  </tr>
                </thead>
                <tbody>
                  {[...tests].reverse().map(t => (
                    <tr key={t.id} style={s.tr}>
                      <td style={s.td}>{formatDate(t.fecha)}</td>
                      <td style={s.td}><strong>T{t.tema}</strong></td>
                      <td style={s.td}>{t.nPreguntas}</td>
                      <td style={{ ...s.td, color: "#2ea87a" }}>{t.aciertos}</td>
                      <td style={{ ...s.td, color: "#e05050" }}>{t.fallos}</td>
                      <td style={s.td}><Pct val={t.pct} /></td>
                      <td style={{ ...s.td, color: "#8b95c9", fontSize: 12, maxWidth: 180 }}>{t.erroresClave}</td>
                      <td style={s.td}><button style={s.btnDel} onClick={() => del(t.id)}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}

// ── FLASHCARDS ───────────────────────────────────────────────────────────────

function Flashcards({ flashcards, setFlashcards }) {
  const [form, setForm] = useState({ tema: "", frente: "", dorso: "", tipo: "Concepto" });
  const [open, setOpen] = useState(false);
  const [review, setReview] = useState(null);
  const [flip, setFlip] = useState(false);
  const [filtroTema, setFiltroTema] = useState("");

  const save = () => {
    if (!form.tema || !form.frente || !form.dorso) return;
    setFlashcards(prev => [...prev, { ...form, id: Date.now(), vistas: 0 }]);
    setForm({ tema: "", frente: "", dorso: "", tipo: "Concepto" });
    setOpen(false);
  };

  const del = (id) => setFlashcards(prev => prev.filter(f => f.id !== id));

  const filtered = filtroTema
    ? flashcards.filter(f => String(f.tema) === String(filtroTema))
    : flashcards;

  const startReview = () => {
    if (filtered.length === 0) return;
    const idx = Math.floor(Math.random() * filtered.length);
    setReview(filtered[idx]);
    setFlip(false);
  };

  return (
    <div>
      <PageHeader title="Sistema de Flashcards" sub="Active recall: concepto · lista · trampa examen" />

      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <button style={s.btnPrimary} onClick={() => setOpen(!open)}>
          <Icon n="add" size={16} /> Nueva tarjeta
        </button>
        {flashcards.length > 0 && (
          <button style={{ ...s.btnPrimary, background: "#2ea87a22", color: "#2ea87a", borderColor: "#2ea87a" }} onClick={startReview}>
            ▶ Repasar
          </button>
        )}
        <select style={{ ...s.input, maxWidth: 160 }} value={filtroTema} onChange={e => setFiltroTema(e.target.value)}>
          <option value="">Todos los temas</option>
          {ALL_TEMAS.map(t => <option key={t} value={t}>Tema {t}</option>)}
        </select>
      </div>

      {review && (
        <div style={s.flashReview} onClick={() => setFlip(!flip)}>
          <div style={{ fontSize: 11, color: "#8b95c9", marginBottom: 8 }}>
            T{review.tema} · {review.tipo} · clic para voltear
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, color: flip ? "#2ea87a" : "#e8ecff", transition: "color 0.2s" }}>
            {flip ? review.dorso : review.frente}
          </div>
          <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
            <button style={{ ...s.smallBtn, borderColor: "#e05050", color: "#e05050" }} onClick={(e) => { e.stopPropagation(); startReview(); }}>
              Siguiente
            </button>
            <button style={{ ...s.smallBtn, borderColor: "#6b7fe8", color: "#6b7fe8" }} onClick={(e) => { e.stopPropagation(); setReview(null); }}>
              Cerrar
            </button>
          </div>
        </div>
      )}

      {open && (
        <Section title="Nueva flashcard" accent="#6b7fe8">
          <div style={s.formGrid}>
            <Field label="Tema">
              <select style={s.input} value={form.tema} onChange={e => setForm({...form, tema: e.target.value})}>
                <option value="">— elige —</option>
                {ALL_TEMAS.map(t => <option key={t} value={t}>Tema {t}</option>)}
              </select>
            </Field>
            <Field label="Tipo">
              <select style={s.input} value={form.tipo} onChange={e => setForm({...form, tipo: e.target.value})}>
                {TIPO_TARJETA.map(t => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Frente (pregunta)" style={{ gridColumn: "1 / -1" }}>
              <input style={s.input} type="text" value={form.frente} onChange={e => setForm({...form, frente: e.target.value})} />
            </Field>
            <Field label="Dorso (respuesta)" style={{ gridColumn: "1 / -1" }}>
              <textarea style={{ ...s.input, height: 80, resize: "vertical" }} value={form.dorso} onChange={e => setForm({...form, dorso: e.target.value})} />
            </Field>
          </div>
          <button style={{ ...s.btnPrimary, marginTop: 12 }} onClick={save}>Guardar tarjeta</button>
        </Section>
      )}

      <Section title={`Tarjetas (${filtered.length})`} accent="#c97d2e">
        {filtered.length === 0 ? <Empty text="Sin flashcards" /> : (
          <div style={{ display: "grid", gap: 8 }}>
            {filtered.map(f => (
              <div key={f.id} style={s.flashCard}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}>
                  <span style={{ ...s.tag, background: "#6b7fe822", color: "#6b7fe8" }}>T{f.tema}</span>
                  <span style={s.tag}>{f.tipo}</span>
                </div>
                <div style={{ fontWeight: 600, color: "#e8ecff", marginBottom: 4 }}>{f.frente}</div>
                <div style={{ color: "#8b95c9", fontSize: 13 }}>{f.dorso}</div>
                <button style={{ ...s.btnDel, marginTop: 8 }} onClick={() => del(f.id)}>✕ Eliminar</button>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

// ── MÉTRICAS ─────────────────────────────────────────────────────────────────

function Metricas({ temas, tests, diario }) {
  const dominioByTema = ALL_TEMAS.map(t => {
    const sesiones = diario.filter(d => String(d.tema) === String(t));
    const testsTema = tests.filter(tt => String(tt.tema) === String(t));
    const avgDominio = sesiones.length
      ? sesiones.reduce((a, d) => a + (parseInt(d.dominio) || 0), 0) / sesiones.length
      : 0;
    const avgTest = testsTema.length
      ? testsTema.reduce((a, tt) => a + (parseFloat(tt.pct) || 0), 0) / testsTema.length
      : null;
    const estado = temas[t]?.estado ?? 0;
    return { tema: t, avgDominio, avgTest, estado, sesiones: sesiones.length };
  });

  const debiles = dominioByTema
    .filter(d => d.sesiones > 0 && d.avgDominio < 3.5)
    .sort((a, b) => a.avgDominio - b.avgDominio)
    .slice(0, 5);

  const testaFallos = [...tests]
    .filter(t => t.pct < 70)
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 5);

  const horasPorTipo = TIPO_ESTUDIO.map(tipo => ({
    tipo,
    horas: diario.filter(d => d.tipo === tipo).reduce((a, d) => a + (parseFloat(d.horas) || 0), 0)
  }));

  const totalHoras = diario.reduce((a, d) => a + (parseFloat(d.horas) || 0), 0);
  const mediaTest = tests.length
    ? Math.round(tests.reduce((a, t) => a + (parseFloat(t.pct) || 0), 0) / tests.length)
    : 0;

  return (
    <div>
      <PageHeader title="Panel de Métricas" sub="Detecta puntos débiles y optimiza tu estudio" />

      <div style={s.grid4}>
        <KPI label="Temas dominados" val={ALL_TEMAS.filter(t => temas[t]?.estado === 2).length} total={ALL_TEMAS.length} color="#2ea87a" icon="check" />
        <KPI label="Media tests" val={`${mediaTest}%`} color={mediaTest >= 70 ? "#2ea87a" : "#e05050"} icon="test" />
        <KPI label="Horas totales" val={totalHoras.toFixed(1)} color="#6b7fe8" icon="calendar" />
        <KPI label="Flashcards" val="—" color="#c97d2e" icon="flash" />
      </div>

      <div style={s.grid2}>
        <Section title="🔴 Temas más débiles" accent="#e05050">
          {debiles.length === 0 ? <Empty text="Sin datos suficientes" /> : debiles.map(d => (
            <div key={d.tema} style={s.rowItem}>
              <strong>Tema {d.tema}</strong>
              <div style={s.miniBar}>
                <div style={{ ...s.miniFill, width: `${(d.avgDominio/5)*100}%`, background: "#e05050" }} />
              </div>
              <span style={{ color: "#e05050" }}>{d.avgDominio.toFixed(1)}/5</span>
            </div>
          ))}
        </Section>

        <Section title="⚠️ Tests bajo 70%" accent="#c97d2e">
          {testaFallos.length === 0 ? <Empty text="¡Todos los tests sobre 70%!" /> : testaFallos.map(t => (
            <div key={t.id} style={s.rowItem}>
              <strong>T{t.tema}</strong>
              <span style={{ color: "#8b95c9", fontSize: 12 }}>{formatDate(t.fecha)}</span>
              <Pct val={t.pct} />
            </div>
          ))}
        </Section>
      </div>

      <Section title="Horas por tipo de estudio" accent="#6b7fe8">
        {horasPorTipo.map(h => (
          <div key={h.tipo} style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 13 }}>
              <span>{h.tipo}</span>
              <span style={{ color: "#8b95c9" }}>{h.horas.toFixed(1)}h</span>
            </div>
            <div style={s.miniBar}>
              <div style={{ ...s.miniFill, width: totalHoras ? `${(h.horas/totalHoras)*100}%` : "0%", background: "#6b7fe8" }} />
            </div>
          </div>
        ))}
      </Section>

      <Section title="Dominio por tema (sesiones registradas)" accent="#2ea87a">
        <div style={{ overflowX: "auto" }}>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>Tema</th>
                <th style={s.th}>Estado</th>
                <th style={s.th}>Sesiones</th>
                <th style={s.th}>Dominio medio</th>
                <th style={s.th}>% test medio</th>
              </tr>
            </thead>
            <tbody>
              {dominioByTema.filter(d => d.sesiones > 0).map(d => (
                <tr key={d.tema} style={s.tr}>
                  <td style={s.td}><strong>T{d.tema}</strong></td>
                  <td style={s.td}>
                    <span style={{ color: ESTADO_COLORS[d.estado] }}>{ESTADO_LABELS[d.estado]}</span>
                  </td>
                  <td style={s.td}>{d.sesiones}</td>
                  <td style={s.td}><Stars n={Math.round(d.avgDominio)} /></td>
                  <td style={s.td}>{d.avgTest !== null ? <Pct val={Math.round(d.avgTest)} /> : <span style={{ color: "#3a3f5c" }}>—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

// ── SIMULACROS ───────────────────────────────────────────────────────────────

function Simulacros({ simulacros, setSimulacros }) {
  const [form, setForm] = useState({ fecha: today(), nPreguntas: 100, aciertos: "", tiempo: "", analisis: "" });
  const [open, setOpen] = useState(false);

  const pct = () => form.nPreguntas && form.aciertos
    ? Math.round((parseInt(form.aciertos) / parseInt(form.nPreguntas)) * 100) : 0;

  const save = () => {
    if (!form.aciertos) return;
    setSimulacros(prev => [...prev, { ...form, pct: pct(), id: Date.now() }]);
    setForm({ fecha: today(), nPreguntas: 100, aciertos: "", tiempo: "", analisis: "" });
    setOpen(false);
  };

  const del = (id) => setSimulacros(prev => prev.filter(s => s.id !== id));

  const maxPct = simulacros.length ? Math.max(...simulacros.map(s => s.pct)) : 0;
  const tendencia = simulacros.length >= 2
    ? simulacros[simulacros.length - 1].pct - simulacros[0].pct
    : null;

  return (
    <div>
      <PageHeader title="Simulacros" sub="Cada 2 semanas · Mide tu evolución real" />

      <div style={s.grid4}>
        <KPI label="Simulacros realizados" val={simulacros.length} color="#6b7fe8" icon="sim" />
        <KPI label="Mejor resultado" val={maxPct ? `${maxPct}%` : "—"} color="#2ea87a" icon="star" />
        <KPI label="Tendencia" val={tendencia !== null ? `${tendencia > 0 ? "+" : ""}${tendencia}%` : "—"} color={tendencia > 0 ? "#2ea87a" : "#e05050"} icon="metrics" />
      </div>

      <button style={{ ...s.btnPrimary, marginBottom: 16 }} onClick={() => setOpen(!open)}>
        <Icon n="add" size={16} /> Nuevo simulacro
      </button>

      {open && (
        <Section title="Registrar simulacro" accent="#6b7fe8">
          <div style={s.formGrid}>
            <Field label="Fecha">
              <input style={s.input} type="date" value={form.fecha} onChange={e => setForm({...form, fecha: e.target.value})} />
            </Field>
            <Field label="Nº preguntas">
              <input style={s.input} type="number" value={form.nPreguntas} onChange={e => setForm({...form, nPreguntas: e.target.value})} />
            </Field>
            <Field label="Aciertos">
              <input style={s.input} type="number" min="0" value={form.aciertos} onChange={e => setForm({...form, aciertos: e.target.value})} />
            </Field>
            <Field label="Tiempo (min)">
              <input style={s.input} type="number" min="0" value={form.tiempo} onChange={e => setForm({...form, tiempo: e.target.value})} />
            </Field>
            <Field label="% (auto)">
              <div style={{ ...s.input, color: pct() >= 70 ? "#2ea87a" : "#e05050", background: "#1e223a", fontWeight: 700 }}>{pct()}%</div>
            </Field>
            <Field label="Análisis / puntos clave" style={{ gridColumn: "1 / -1" }}>
              <textarea style={{ ...s.input, height: 80 }} value={form.analisis} onChange={e => setForm({...form, analisis: e.target.value})} />
            </Field>
          </div>
          <button style={{ ...s.btnPrimary, marginTop: 12 }} onClick={save}>Guardar</button>
        </Section>
      )}

      {/* Gráfico de evolución */}
      {simulacros.length >= 2 && (
        <Section title="Evolución de simulacros" accent="#2ea87a">
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 100, padding: "8px 0" }}>
            {simulacros.map((s, i) => (
              <div key={s.id} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <span style={{ fontSize: 10, color: "#8b95c9" }}>{s.pct}%</span>
                <div style={{ width: "100%", height: `${s.pct}%`, background: s.pct >= 70 ? "#2ea87a" : "#e05050", borderRadius: 4, minHeight: 4, transition: "height 0.3s" }} />
                <span style={{ fontSize: 10, color: "#8b95c9" }}>S{i+1}</span>
              </div>
            ))}
          </div>
          <div style={{ borderTop: "1px dashed #2ea87a44", paddingTop: 4, fontSize: 11, color: "#2ea87a44", textAlign: "right" }}>
            umbral 70%
          </div>
        </Section>
      )}

      <Section title={`Historial (${simulacros.length})`} accent="#c97d2e">
        {simulacros.length === 0 ? <Empty text="Sin simulacros registrados aún" /> : (
          [...simulacros].reverse().map((s, i) => (
            <div key={s.id} style={{ ...s, ...{ background: "#1a1f38", borderRadius: 8, padding: "12px 16px", marginBottom: 8 } }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <div>
                  <strong style={{ color: "#e8ecff" }}>Simulacro #{simulacros.length - i}</strong>
                  <span style={{ color: "#8b95c9", fontSize: 12, marginLeft: 8 }}>{formatDate(s.fecha)}</span>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <Pct val={s.pct} large />
                  <button style={s.btnDel} onClick={() => del(s.id)}>✕</button>
                </div>
              </div>
              <div style={{ fontSize: 12, color: "#8b95c9" }}>
                {s.aciertos}/{s.nPreguntas} correctas · {s.tiempo ? `${s.tiempo} min` : "—"}
              </div>
              {s.analisis && <div style={{ fontSize: 12, color: "#c97d2e", marginTop: 6 }}>{s.analisis}</div>}
            </div>
          ))
        )}
      </Section>
    </div>
  );
}

// ── ATOMS ────────────────────────────────────────────────────────────────────

function PageHeader({ title, sub }) {
  return (
    <div style={s.pageHeader}>
      <h1 style={s.pageTitle}>{title}</h1>
      {sub && <p style={s.pageSub}>{sub}</p>}
    </div>
  );
}

function Section({ title, accent = "#6b7fe8", children }) {
  return (
    <div style={{ ...s.section, borderLeftColor: accent, marginTop: 16 }}>
      <div style={{ ...s.sectionTitle, color: accent }}>{title}</div>
      {children}
    </div>
  );
}

function KPI({ label, val, total, color, icon }) {
  return (
    <div style={s.kpi}>
      <div style={{ ...s.kpiIcon, color, background: color + "22" }}>
        <Icon n={icon} size={20} />
      </div>
      <div style={{ ...s.kpiVal, color }}>
        {val}{total !== undefined ? <span style={{ color: "#8b95c9", fontSize: 14 }}>/{total}</span> : ""}
      </div>
      <div style={s.kpiLabel}>{label}</div>
    </div>
  );
}

function Field({ label, children, style }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4, ...style }}>
      <label style={{ fontSize: 11, color: "#8b95c9", textTransform: "uppercase", letterSpacing: 1 }}>{label}</label>
      {children}
    </div>
  );
}

function Stars({ n }) {
  return (
    <span>
      {[1,2,3,4,5].map(i => (
        <span key={i} style={{ color: i <= n ? "#c97d2e" : "#2a2f4a", fontSize: 14 }}>★</span>
      ))}
    </span>
  );
}

function Pct({ val, large }) {
  const color = val >= 80 ? "#2ea87a" : val >= 60 ? "#c97d2e" : "#e05050";
  return (
    <span style={{ color, fontWeight: 700, fontSize: large ? 18 : 14 }}>{val}%</span>
  );
}

function Empty({ text }) {
  return <div style={{ color: "#3a3f5c", padding: "20px 0", textAlign: "center", fontSize: 13 }}>{text}</div>;
}

// ── STYLES ───────────────────────────────────────────────────────────────────

const s = {
  root: { display: "flex", minHeight: "100vh", background: "#0a0d1a", color: "#c5cae9", fontFamily: "'DM Mono', 'Fira Code', monospace" },
  sidebar: { width: 220, background: "#0e1229", borderRight: "1px solid #1e223a", display: "flex", flexDirection: "column", padding: "20px 0", flexShrink: 0, position: "sticky", top: 0, height: "100vh", overflowY: "auto" },
  logo: { display: "flex", alignItems: "center", gap: 10, padding: "0 20px 24px", borderBottom: "1px solid #1e223a" },
  logoIcon: { fontSize: 24 },
  logoTitle: { fontWeight: 700, color: "#e8ecff", fontSize: 14 },
  logoSub: { color: "#6b7fe8", fontSize: 11, letterSpacing: 1 },
  navList: { flex: 1, padding: "12px 8px", display: "flex", flexDirection: "column", gap: 2 },
  navBtn: { display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 8, border: "none", background: "transparent", color: "#8b95c9", cursor: "pointer", fontSize: 13, textAlign: "left", width: "100%", transition: "all 0.15s", position: "relative" },
  navBtnActive: { background: "#6b7fe822", color: "#e8ecff" },
  badge: { marginLeft: "auto", background: "#e05050", color: "#fff", fontSize: 10, fontWeight: 700, borderRadius: 10, padding: "2px 6px" },
  sidebarFooter: { padding: "16px 20px", borderTop: "1px solid #1e223a" },
  sidebarStat: { display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 6 },
  progressBar: { height: 4, background: "#1e223a", borderRadius: 2, overflow: "hidden" },
  progressFill: { height: "100%", background: "#6b7fe8", borderRadius: 2, transition: "width 0.5s" },
  main: { flex: 1, padding: 28, overflowY: "auto", maxWidth: "100%" },
  pageHeader: { marginBottom: 24 },
  pageTitle: { margin: 0, fontSize: 24, fontWeight: 700, color: "#e8ecff", letterSpacing: -0.5 },
  pageSub: { margin: "4px 0 0", color: "#8b95c9", fontSize: 13 },
  section: { background: "#0e1229", borderRadius: 10, padding: "16px 20px", borderLeft: "3px solid #6b7fe8" },
  sectionTitle: { fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", marginBottom: 14, color: "#6b7fe8" },
  grid4: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 16 },
  grid2: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12, marginTop: 16 },
  kpi: { background: "#0e1229", borderRadius: 10, padding: 16, display: "flex", flexDirection: "column", gap: 6 },
  kpiIcon: { width: 36, height: 36, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" },
  kpiVal: { fontSize: 26, fontWeight: 700, lineHeight: 1 },
  kpiLabel: { fontSize: 11, color: "#8b95c9", textTransform: "uppercase", letterSpacing: 0.5 },
  temaGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12, marginTop: 4 },
  temaCard: { background: "#13182e", borderRadius: 10, padding: 14, border: "1px solid" },
  temaNum: { fontWeight: 700, color: "#e8ecff", fontSize: 14 },
  estadoBadge: { fontSize: 10, fontWeight: 700, borderRadius: 4, padding: "2px 8px", letterSpacing: 0.5 },
  temaChip: { width: 32, height: 28, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#e8ecff", cursor: "pointer", transition: "transform 0.1s" },
  semanaGroup: { display: "flex", alignItems: "center", gap: 6 },
  semanaLabel: { fontSize: 10, color: "#8b95c9", width: 20, textAlign: "right" },
  repasoRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #1e223a" },
  repasoChip: { padding: "3px 8px", borderRadius: 4, fontSize: 11, border: "none", cursor: "pointer", fontFamily: "inherit" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: { textAlign: "left", padding: "8px 10px", color: "#8b95c9", fontSize: 11, letterSpacing: 0.5, borderBottom: "1px solid #1e223a", whiteSpace: "nowrap" },
  td: { padding: "8px 10px", borderBottom: "1px solid #1a1f38", color: "#c5cae9" },
  tr: { transition: "background 0.15s" },
  formGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 },
  input: { background: "#13182e", border: "1px solid #2a2f4a", borderRadius: 6, color: "#e8ecff", padding: "8px 12px", fontSize: 13, fontFamily: "inherit", width: "100%", boxSizing: "border-box", outline: "none" },
  btnPrimary: { display: "flex", alignItems: "center", gap: 8, padding: "9px 18px", background: "#6b7fe822", border: "1px solid #6b7fe8", borderRadius: 8, color: "#6b7fe8", cursor: "pointer", fontSize: 13, fontFamily: "inherit", fontWeight: 600 },
  btnGreen: { padding: "6px 14px", background: "#2ea87a22", border: "1px solid #2ea87a", borderRadius: 6, color: "#2ea87a", cursor: "pointer", fontSize: 12, fontFamily: "inherit" },
  btnDel: { padding: "4px 10px", background: "transparent", border: "1px solid #2a2f4a", borderRadius: 6, color: "#8b95c9", cursor: "pointer", fontSize: 12, fontFamily: "inherit" },
  smallBtn: { padding: "4px 10px", background: "transparent", border: "1px solid", borderRadius: 6, cursor: "pointer", fontSize: 11, fontFamily: "inherit" },
  tag: { display: "inline-block", padding: "2px 8px", background: "#2a2f4a", borderRadius: 4, fontSize: 11, color: "#8b95c9" },
  rowItem: { display: "flex", alignItems: "center", gap: 12, padding: "8px 0", borderBottom: "1px solid #1e223a", fontSize: 13 },
  miniBar: { flex: 1, height: 4, background: "#1e223a", borderRadius: 2, overflow: "hidden" },
  miniFill: { height: "100%", borderRadius: 2, transition: "width 0.4s" },
  flashReview: { background: "#13182e", border: "2px solid #6b7fe8", borderRadius: 12, padding: 24, marginBottom: 16, cursor: "pointer", textAlign: "center" },
  flashCard: { background: "#13182e", borderRadius: 8, padding: 14, border: "1px solid #1e223a" },
  btnReset: { marginTop: 12, width: "100%", padding: "8px 0", background: "transparent", border: "1px solid #e0505044", borderRadius: 6, color: "#e05050", cursor: "pointer", fontSize: 11, fontFamily: "inherit", letterSpacing: 0.5 },
};

const css = `
  * { box-sizing: border-box; }
  body { margin: 0; }
  @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&display=swap');
  button:hover { opacity: 0.85; }
  tr:hover { background: #13182e !important; }
  input[type=range] { accent-color: #6b7fe8; }
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: #0a0d1a; }
  ::-webkit-scrollbar-thumb { background: #2a2f4a; border-radius: 3px; }
  select option { background: #13182e; }
`;
