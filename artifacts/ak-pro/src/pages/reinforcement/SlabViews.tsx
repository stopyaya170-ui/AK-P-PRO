import type { SlabParams, SlabCalc } from "./engines";

const BAR_DIAMETERS = [6, 8, 10, 12, 16, 20, 25, 32];

// ─── Slab Section 2D (1m strip cross-section) ─────────────────────────────────
export function SlabSection2D({ params, calc }: { params: SlabParams; calc: SlabCalc }) {
  const STRIP_W = 1000; // 1m strip width in mm (scaled for SVG)
  const H = calc.H;
  const cv = params.cover;
  const db = params.botBars.diameter, dt = params.topBars.diameter;
  const spb = params.botBars.spacing, spt = params.topBars.spacing;
  const PL = 65, PR = 30, PT = 35, PB = 55;
  const SCALE = 0.38; // mm to SVG units
  const SW = STRIP_W * SCALE, SH = H * SCALE;
  const VW = SW + PL + PR, VH = SH + PT + PB;
  const bx = (x: number) => PL + x * SCALE;
  const by = (y: number) => PT + SH - y * SCALE;

  // Bar positions
  const y_bot = cv + db / 2;
  const y_top = H - cv - dt / 2;
  const botBars: number[] = [];
  for (let x = spb / 2; x < STRIP_W; x += spb) botBars.push(x);
  const topBars: number[] = [];
  for (let x = spt / 2; x < STRIP_W; x += spt) topBars.push(x);

  // Cap to reasonable display count
  const maxBars = 40;
  const botShow = botBars.length > maxBars ? botBars.filter((_, i) => i % Math.ceil(botBars.length / maxBars) === 0) : botBars;
  const topShow = topBars.length > maxBars ? topBars.filter((_, i) => i % Math.ceil(topBars.length / maxBars) === 0) : topBars;

  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} style={{ width: "100%", height: "100%", maxHeight: 400 }} fontFamily="'Fira Code',monospace">
      <rect width={VW} height={VH} fill="#0d1117" />
      <defs>
        <pattern id="sl-hatch" x={PL} y={PT} width="18" height="18" patternUnits="userSpaceOnUse">
          <line x1="0" y1="18" x2="18" y2="0" stroke="#1e3a5f" strokeWidth="1.1" />
        </pattern>
        <clipPath id="sl-clip"><rect x={bx(0)} y={PT} width={SW} height={SH} /></clipPath>
      </defs>
      <rect x={bx(0)} y={PT} width={SW} height={SH} fill="url(#sl-hatch)" clipPath="url(#sl-clip)" />
      {/* Cover lines */}
      {[cv, H - cv].map((y, i) => (
        <line key={i} x1={bx(0)} y1={by(y)} x2={bx(STRIP_W)} y2={by(y)} stroke="#1d4ed8" strokeWidth="0.7" strokeDasharray="5 3" opacity={0.5} />
      ))}
      {/* Bottom bars */}
      {botShow.map((x, i) => (
        <g key={`b${i}`}>
          <circle cx={bx(x)} cy={by(y_bot)} r={Math.max(db * SCALE / 2, 2.5)} fill="#450a0a" />
          <circle cx={bx(x)} cy={by(y_bot)} r={Math.max(db * SCALE / 2 - 0.5, 2)} fill="#dc2626" />
        </g>
      ))}
      {/* Top bars */}
      {topShow.map((x, i) => (
        <g key={`t${i}`}>
          <circle cx={bx(x)} cy={by(y_top)} r={Math.max(dt * SCALE / 2, 2)} fill="#450a0a" />
          <circle cx={bx(x)} cy={by(y_top)} r={Math.max(dt * SCALE / 2 - 0.5, 1.5)} fill="#9333ea" />
        </g>
      ))}
      {/* Outline */}
      <rect x={bx(0)} y={PT} width={SW} height={SH} fill="none" stroke="#4b7099" strokeWidth="2" />
      {/* Width dim */}
      <line x1={bx(0)} y1={PT + SH + 13} x2={bx(0)} y2={PT + SH + 23} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={bx(STRIP_W)} y1={PT + SH + 13} x2={bx(STRIP_W)} y2={PT + SH + 23} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={bx(0)} y1={PT + SH + 18} x2={bx(STRIP_W)} y2={PT + SH + 18} stroke="#60a5fa" strokeWidth="0.9" />
      <text x={bx(STRIP_W / 2)} y={PT + SH + 36} textAnchor="middle" fontSize="11" fill="#60a5fa">1000mm (1m strip)</text>
      {/* Height dim */}
      <line x1={PL - 12} y1={PT} x2={PL - 24} y2={PT} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={PL - 12} y1={PT + SH} x2={PL - 24} y2={PT + SH} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={PL - 18} y1={PT} x2={PL - 18} y2={PT + SH} stroke="#60a5fa" strokeWidth="0.9" />
      <text x={PL - 34} y={PT + SH / 2} textAnchor="middle" fontSize="11" fill="#60a5fa"
        transform={`rotate(-90,${PL - 34},${PT + SH / 2})`}>h = {H}mm</text>
      {/* Labels */}
      <text x={bx(STRIP_W / 2)} y={PT - 12} textAnchor="middle" fontSize="10.5" fill="#fca5a5">
        Ø{db}@{spb} BOT  ·  Ø{dt}@{spt} TOP  (per 1m)
      </text>
      <text x={bx(3)} y={by(H - cv / 2)} fontSize="8" fill="#60a5fa" opacity={0.7}>c={cv}mm</text>
      <text x={bx(STRIP_W / 2)} y={by(calc.d_eff)} textAnchor="middle" fontSize="9" fill="#a78bfa" opacity={0.8}>d={calc.d_eff}mm</text>
    </svg>
  );
}

// ─── Slab Elevation 2D ────────────────────────────────────────────────────────
export function SlabElevation2D({ params, calc }: { params: SlabParams; calc: SlabCalc }) {
  const L = params.span * 1000, H = calc.H;
  const cv = params.cover, db = params.botBars.diameter, dt = params.topBars.diameter;
  const y_bot = cv + db / 2, y_top = H - cv - dt / 2;
  const SCALE_X = 0.35, SCALE_Y = 0.5;
  const PL = 30, PR = 20, PT = 25, PB = 45;
  const SL = L * SCALE_X, SH = H * SCALE_Y;
  const VW = SL + PL + PR, VH = SH + PT + PB;
  const ex = (z: number) => PL + z * SCALE_X;
  const ey = (y: number) => PT + SH - y * SCALE_Y;
  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} style={{ width: "100%", height: "auto", maxHeight: 280 }} fontFamily="'Fira Code',monospace">
      <rect width={VW} height={VH} fill="#0d1117" />
      <defs>
        <pattern id="sle-hatch" x={PL} y={PT} width="22" height="22" patternUnits="userSpaceOnUse">
          <line x1="0" y1="22" x2="22" y2="0" stroke="#1e3a5f" strokeWidth="1" />
        </pattern>
        <clipPath id="sle-clip"><rect x={ex(0)} y={PT} width={SL} height={SH} /></clipPath>
      </defs>
      <rect x={ex(0)} y={PT} width={SL} height={SH} fill="url(#sle-hatch)" clipPath="url(#sle-clip)" />
      <rect x={ex(0)} y={PT} width={SL} height={SH} fill="none" stroke="#4b7099" strokeWidth="2" />
      {/* Bottom bar */}
      <line x1={ex(cv)} y1={ey(y_bot)} x2={ex(L - cv)} y2={ey(y_bot)} stroke="#dc2626" strokeWidth={Math.max(db * 0.4 * SCALE_Y, 2.5)} />
      {/* Top bar */}
      <line x1={ex(cv)} y1={ey(y_top)} x2={ex(L - cv)} y2={ey(y_top)} stroke="#9333ea" strokeWidth={Math.max(dt * 0.4 * SCALE_Y, 2)} />
      {/* End hooks bottom */}
      {[cv, L - cv].map((x, i) => (
        <line key={i} x1={ex(x)} y1={ey(y_bot)} x2={ex(x)} y2={ey(y_bot) + db * 5 * SCALE_Y}
          stroke="#ef4444" strokeWidth={Math.max(db * 0.35 * SCALE_Y, 1.5)} strokeLinecap="round" />
      ))}
      {/* Labels */}
      <text x={ex(L * 0.12)} y={ey(y_bot) + 16} fontSize="12" fill="#fca5a5">Ø{db}@{params.botBars.spacing}</text>
      <text x={ex(L * 0.12)} y={ey(y_top) - 7} fontSize="12" fill="#d8b4fe">Ø{dt}@{params.topBars.spacing}</text>
      {/* Span */}
      <line x1={ex(0)} y1={PT + SH + 18} x2={ex(L)} y2={PT + SH + 18} stroke="#60a5fa" strokeWidth="1.5" />
      <line x1={ex(0)} y1={PT + SH + 10} x2={ex(0)} y2={PT + SH + 26} stroke="#60a5fa" strokeWidth="1.5" />
      <line x1={ex(L)} y1={PT + SH + 10} x2={ex(L)} y2={PT + SH + 26} stroke="#60a5fa" strokeWidth="1.5" />
      <text x={ex(L / 2)} y={PT + SH + 40} textAnchor="middle" fontSize="14" fill="#60a5fa">L = {params.span}m</text>
    </svg>
  );
}

// ─── Slab Schedule Table ──────────────────────────────────────────────────────
export function SlabScheduleTable({ params, calc }: { params: SlabParams; calc: SlabCalc }) {
  const db = params.botBars.diameter, dt = params.topBars.diameter;
  const L = params.span * 1000;
  const bot_len = L + 2 * 12 * db;
  const top_len = L;
  const rows = [
    { mark: "01", pos: "Bottom (per m)", dia: db, count: `${(1000 / params.botBars.spacing).toFixed(1)}/m`, shape: "Straight+Hooks", len: bot_len, as: calc.As_bot, wt: calc.weight_bot_m2 },
    { mark: "02", pos: "Top (per m)",    dia: dt, count: `${(1000 / params.topBars.spacing).toFixed(1)}/m`, shape: "Straight",       len: top_len, as: calc.As_top, wt: calc.weight_top_m2 },
  ];
  const th: React.CSSProperties = { fontSize: 10.5, fontWeight: 700, color: "#C9A227", textTransform: "uppercase", letterSpacing: "0.06em", padding: "8px 12px", textAlign: "left", borderBottom: "1px solid rgba(255,255,255,0.1)", whiteSpace: "nowrap" };
  const td: React.CSSProperties = { fontSize: 12.5, padding: "9px 12px", borderBottom: "1px solid rgba(255,255,255,0.04)", fontFamily: "monospace" };
  return (
    <div>
      <div style={{ overflowX: "auto", borderRadius: 10, border: "1px solid rgba(255,255,255,0.07)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "rgba(255,255,255,0.03)" }}>
              {["Mark", "Position", "Dia (mm)", "No./m", "Shape", "Length (mm)", "As (mm²/m)", "Wt (kg/m²)"].map(h => (
                <th key={h} style={th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.mark}>
                <td style={{ ...td, color: "hsl(var(--primary))", fontWeight: 700 }}>{row.mark}</td>
                <td style={{ ...td, color: row.pos.includes("Bottom") ? "#fca5a5" : "#d8b4fe" }}>{row.pos}</td>
                <td style={{ ...td, color: "#60a5fa" }}>Ø{row.dia}</td>
                <td style={{ ...td, color: "#34d399" }}>{row.count}</td>
                <td style={{ ...td, color: "hsl(var(--muted-foreground))", fontSize: 11 }}>{row.shape}</td>
                <td style={td}>{row.len.toFixed(0)}</td>
                <td style={td}>{row.as.toFixed(0)}</td>
                <td style={{ ...td, color: "#fbbf24", fontWeight: 600 }}>{row.wt.toFixed(2)}</td>
              </tr>
            ))}
            <tr style={{ background: "rgba(201,162,39,0.05)" }}>
              <td colSpan={7} style={{ ...td, fontWeight: 700, color: "hsl(var(--primary))", textAlign: "right" }}>TOTAL STEEL (per m²)</td>
              <td style={{ ...td, fontWeight: 800, color: "#fbbf24", fontSize: 14 }}>{calc.weight_total_m2.toFixed(2)} kg</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
        {[
          { label: "h (thickness)", val: `${calc.H} mm`,                          color: "#94a3b8" },
          { label: "d effective",   val: `${calc.d_eff} mm`,                       color: "#34d399" },
          { label: "As bot/m",      val: `${calc.As_bot.toFixed(0)} mm²/m`,        color: "#fca5a5" },
          { label: "As top/m",      val: `${calc.As_top.toFixed(0)} mm²/m`,        color: "#d8b4fe" },
          { label: "ρ bottom",      val: `${(calc.rho_bot * 100).toFixed(3)}%`,    color: "#60a5fa" },
          { label: "Steel/m²",      val: `${calc.weight_total_m2.toFixed(1)} kg`,  color: "#fbbf24" },
        ].map(({ label, val, color }) => (
          <div key={label} style={{ padding: "8px 14px", borderRadius: 8, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <p style={{ fontSize: 10, color: "hsl(var(--muted-foreground))", marginBottom: 2 }}>{label}</p>
            <p style={{ fontSize: 13, fontWeight: 700, color, fontFamily: "monospace" }}>{val}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Slab Input Panel ─────────────────────────────────────────────────────────
function NumInput({ label, value, onChange, unit, min, max, step }: {
  label: string; value: number; onChange: (v: number) => void;
  unit: string; min?: number; max?: number; step?: number;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={{ fontSize: 10, fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</label>
      <div style={{ display: "flex", alignItems: "center", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8 }}>
        <input
          type="number" value={value}
          onChange={e => onChange(Math.max(min ?? 0, Math.min(max ?? Infinity, parseFloat(e.target.value) || 0)))}
          min={min} max={max} step={step ?? 1}
          style={{ flex: 1, background: "none", border: "none", outline: "none", color: "hsl(var(--foreground))", fontSize: 13, fontWeight: 600, padding: "7px 10px", fontFamily: "monospace", minWidth: 0 }}
        />
        <span style={{ fontSize: 10.5, color: "hsl(var(--primary))", padding: "0 8px", borderLeft: "1px solid rgba(255,255,255,0.06)", flexShrink: 0 }}>{unit}</span>
      </div>
    </div>
  );
}

function DiaPicker({ value, onChange, color }: { value: number; onChange: (d: number) => void; color: string }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
      {BAR_DIAMETERS.map(d => (
        <button key={d} onClick={() => onChange(d)}
          style={{
            padding: "4px 8px", borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "monospace",
            background: value === d ? `${color}22` : "rgba(255,255,255,0.04)",
            border: value === d ? `1px solid ${color}88` : "1px solid rgba(255,255,255,0.07)",
            color: value === d ? color : "hsl(var(--muted-foreground))",
          }}>Ø{d}</button>
      ))}
    </div>
  );
}

export function SlabInputPanel({ params, onChange }: { params: SlabParams; onChange: (p: SlabParams) => void }) {
  const set = <K extends keyof SlabParams>(k: K, v: SlabParams[K]) => onChange({ ...params, [k]: v });
  return (
    <>
      <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>SLAB GEOMETRY</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <NumInput label="Span" value={params.span} onChange={v => set("span", v)} unit="m" min={1} max={12} step={0.5} />
          <NumInput label="Thickness h" value={params.thickness} onChange={v => set("thickness", v)} unit="cm" min={8} max={60} />
          <NumInput label="Cover c" value={params.cover} onChange={v => set("cover", v)} unit="mm" min={10} max={50} step={5} />
        </div>
      </div>
      <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: "#fca5a5", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>BOTTOM BARS</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div>
            <label style={{ fontSize: 10, fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>Diameter</label>
            <DiaPicker value={params.botBars.diameter} onChange={d => onChange({ ...params, botBars: { ...params.botBars, diameter: d } })} color="#dc2626" />
          </div>
          <NumInput label="Spacing" value={params.botBars.spacing} onChange={v => onChange({ ...params, botBars: { ...params.botBars, spacing: v } })} unit="mm" min={80} max={400} step={25} />
        </div>
      </div>
      <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: "#d8b4fe", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>TOP BARS</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div>
            <label style={{ fontSize: 10, fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>Diameter</label>
            <DiaPicker value={params.topBars.diameter} onChange={d => onChange({ ...params, topBars: { ...params.topBars, diameter: d } })} color="#9333ea" />
          </div>
          <NumInput label="Spacing" value={params.topBars.spacing} onChange={v => onChange({ ...params, topBars: { ...params.topBars, spacing: v } })} unit="mm" min={80} max={400} step={25} />
        </div>
      </div>
      <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: "#60a5fa", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>MATERIALS</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <NumInput label="fc′" value={params.fc} onChange={v => set("fc", v)} unit="MPa" min={15} max={80} step={5} />
          <NumInput label="fy" value={params.fy} onChange={v => set("fy", v)} unit="MPa" min={240} max={600} step={60} />
        </div>
      </div>
    </>
  );
}
