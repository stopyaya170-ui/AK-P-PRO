import type { FootingParams, FootingCalc } from "./engines";

const BAR_DIAMETERS = [6, 8, 10, 12, 16, 20, 25, 32];

// ─── Footing Plan 2D (Top View) ───────────────────────────────────────────────
export function FootingPlan2D({ params, calc }: { params: FootingParams; calc: FootingCalc }) {
  const { Lx_mm, Ly_mm, barX_pos, barY_pos } = calc;
  const col_b = params.col_b * 10, col_h = params.col_h * 10;
  const dx = params.barsX.diameter, dy = params.barsY.diameter;
  const PL = 55, PR = 30, PT = 35, PB = 55;
  const MAX_DIM = Math.max(Lx_mm, Ly_mm);
  const SCALE = Math.min(0.45, 420 / MAX_DIM);
  const SX = Lx_mm * SCALE, SY = Ly_mm * SCALE;
  const VW = SX + PL + PR, VH = SY + PT + PB;
  const px = (x: number) => PL + x * SCALE;
  const py = (y: number) => PT + y * SCALE;

  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} style={{ width: "100%", height: "100%", maxHeight: 520 }} fontFamily="'Fira Code',monospace">
      <rect width={VW} height={VH} fill="#0d1117" />
      <defs>
        <pattern id="ft-hatch" x={PL} y={PT} width="20" height="20" patternUnits="userSpaceOnUse">
          <line x1="0" y1="20" x2="20" y2="0" stroke="#1e3a5f" strokeWidth="1.1" />
        </pattern>
        <clipPath id="ft-clip"><rect x={px(0)} y={py(0)} width={SX} height={SY} /></clipPath>
      </defs>
      <rect x={px(0)} y={py(0)} width={SX} height={SY} fill="url(#ft-hatch)" clipPath="url(#ft-clip)" />
      {/* Bars in X direction (horizontal lines) */}
      {barX_pos.map((yb, i) => (
        <line key={`bx${i}`} x1={px(0)} y1={py(yb)} x2={px(Lx_mm)} y2={py(yb)}
          stroke="#dc2626" strokeWidth={Math.max(dx * SCALE * 0.6, 1.5)} opacity={0.85} />
      ))}
      {/* Bars in Y direction (vertical lines) */}
      {barY_pos.map((xb, i) => (
        <line key={`by${i}`} x1={px(xb)} y1={py(0)} x2={px(xb)} y2={py(Ly_mm)}
          stroke="#9333ea" strokeWidth={Math.max(dy * SCALE * 0.6, 1.5)} opacity={0.75} />
      ))}
      {/* Column stub */}
      <rect
        x={px((Lx_mm - col_b) / 2)} y={py((Ly_mm - col_h) / 2)}
        width={col_b * SCALE} height={col_h * SCALE}
        fill="rgba(99,102,241,0.15)" stroke="#6366f1" strokeWidth="2" strokeDasharray="6 3"
      />
      <text x={px(Lx_mm / 2)} y={py((Ly_mm - col_h) / 2 + col_h / 2) + 4} textAnchor="middle" fontSize="9" fill="#a5b4fc">COL</text>
      {/* Footing outline */}
      <rect x={px(0)} y={py(0)} width={SX} height={SY} fill="none" stroke="#4b7099" strokeWidth="2" />
      {/* Lx dimension */}
      <line x1={px(0)} y1={py(Ly_mm) + 14} x2={px(0)} y2={py(Ly_mm) + 24} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={px(Lx_mm)} y1={py(Ly_mm) + 14} x2={px(Lx_mm)} y2={py(Ly_mm) + 24} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={px(0)} y1={py(Ly_mm) + 19} x2={px(Lx_mm)} y2={py(Ly_mm) + 19} stroke="#60a5fa" strokeWidth="0.9" />
      <text x={px(Lx_mm / 2)} y={py(Ly_mm) + 37} textAnchor="middle" fontSize="11" fill="#60a5fa">Lx = {Lx_mm}mm</text>
      {/* Ly dimension */}
      <line x1={PL - 14} y1={py(0)} x2={PL - 26} y2={py(0)} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={PL - 14} y1={py(Ly_mm)} x2={PL - 26} y2={py(Ly_mm)} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={PL - 20} y1={py(0)} x2={PL - 20} y2={py(Ly_mm)} stroke="#60a5fa" strokeWidth="0.9" />
      <text x={PL - 36} y={py(Ly_mm / 2)} textAnchor="middle" fontSize="11" fill="#60a5fa"
        transform={`rotate(-90,${PL - 36},${py(Ly_mm / 2)})`}>Ly = {Ly_mm}mm</text>
      {/* Legend */}
      <text x={px(Lx_mm / 2)} y={PT - 12} textAnchor="middle" fontSize="10.5" fill="#94a3b8">PLAN VIEW — {calc.n_x}Ø{dx} X-dir · {calc.n_y}Ø{dy} Y-dir</text>
    </svg>
  );
}

// ─── Footing Elevation 2D (Section X-X) ──────────────────────────────────────
export function FootingElevation2D({ params, calc }: { params: FootingParams; calc: FootingCalc }) {
  const { Lx_mm, D_mm } = calc;
  const col_b = params.col_b * 10, cv = params.cover;
  const dx = params.barsX.diameter, dy = params.barsY.diameter;
  const y_bar = cv + dy + dx / 2;
  const PL = 60, PR = 30, PT = 35, PB = 50;
  const SCALE_X = Math.min(0.45, 420 / Lx_mm);
  const SCALE_Y = Math.min(1.2, 200 / D_mm);
  const SX = Lx_mm * SCALE_X, SY = D_mm * SCALE_Y;
  const VW = SX + PL + PR, VH = SY + PT + PB + 60;
  const ex = (x: number) => PL + x * SCALE_X;
  const ey = (y: number) => PT + SY - y * SCALE_Y;

  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} style={{ width: "100%", height: "auto", maxHeight: 320 }} fontFamily="'Fira Code',monospace">
      <rect width={VW} height={VH} fill="#0d1117" />
      <defs>
        <pattern id="ftel-hatch" x={PL} y={PT} width="20" height="20" patternUnits="userSpaceOnUse">
          <line x1="0" y1="20" x2="20" y2="0" stroke="#1e3a5f" strokeWidth="1.1" />
        </pattern>
        <clipPath id="ftel-clip"><rect x={ex(0)} y={PT} width={SX} height={SY} /></clipPath>
      </defs>
      <rect x={ex(0)} y={PT} width={SX} height={SY} fill="url(#ftel-hatch)" clipPath="url(#ftel-clip)" />
      <rect x={ex(0)} y={PT} width={SX} height={SY} fill="none" stroke="#4b7099" strokeWidth="2" />
      {/* Cover line */}
      <line x1={ex(0)} y1={ey(cv + dy + dx)} x2={ex(Lx_mm)} y2={ey(cv + dy + dx)} stroke="#1d4ed8" strokeWidth="0.7" strokeDasharray="5 3" opacity={0.5} />
      {/* X-direction bars at bottom */}
      {calc.barX_pos.slice(0, 20).map((yb, i) => (
        <g key={`xb${i}`}>
          <circle cx={ex(yb)} cy={ey(y_bar)} r={Math.max(dx * SCALE_X / 2, 2.5)} fill="#450a0a" />
          <circle cx={ex(yb)} cy={ey(y_bar)} r={Math.max(dx * SCALE_X / 2 - 0.5, 2)} fill="#dc2626" />
        </g>
      ))}
      {/* Y-direction bar strip (shown as horizontal line) */}
      <line x1={ex(cv)} y1={ey(cv + dy / 2)} x2={ex(Lx_mm - cv)} y2={ey(cv + dy / 2)}
        stroke="#9333ea" strokeWidth={Math.max(dy * SCALE_Y * 0.5, 2)} opacity={0.75} />
      {/* Column stub above */}
      <rect
        x={ex((Lx_mm - col_b) / 2)} y={PT - 35}
        width={col_b * SCALE_X} height={38}
        fill="rgba(99,102,241,0.12)" stroke="#6366f1" strokeWidth="1.5"
      />
      <text x={ex(Lx_mm / 2)} y={PT - 20} textAnchor="middle" fontSize="9" fill="#a5b4fc">{params.col_b}×{params.col_h}</text>
      {/* Depth dim */}
      <line x1={PL - 14} y1={PT} x2={PL - 26} y2={PT} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={PL - 14} y1={PT + SY} x2={PL - 26} y2={PT + SY} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={PL - 20} y1={PT} x2={PL - 20} y2={PT + SY} stroke="#60a5fa" strokeWidth="0.9" />
      <text x={PL - 36} y={PT + SY / 2} textAnchor="middle" fontSize="10" fill="#60a5fa"
        transform={`rotate(-90,${PL - 36},${PT + SY / 2})`}>D = {D_mm}mm</text>
      {/* Width dim */}
      <line x1={ex(0)} y1={PT + SY + 14} x2={ex(0)} y2={PT + SY + 24} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={ex(Lx_mm)} y1={PT + SY + 14} x2={ex(Lx_mm)} y2={PT + SY + 24} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={ex(0)} y1={PT + SY + 19} x2={ex(Lx_mm)} y2={PT + SY + 19} stroke="#60a5fa" strokeWidth="0.9" />
      <text x={ex(Lx_mm / 2)} y={PT + SY + 37} textAnchor="middle" fontSize="11" fill="#60a5fa">Lx = {Lx_mm}mm  (Section X-X)</text>
      {/* Cover label */}
      <text x={ex(3)} y={ey(cv + dy + dx) - 3} fontSize="8" fill="#60a5fa" opacity={0.7}>c={cv}mm</text>
    </svg>
  );
}

// ─── Footing Schedule Table ───────────────────────────────────────────────────
export function FootingScheduleTable({ params, calc }: { params: FootingParams; calc: FootingCalc }) {
  const dx = params.barsX.diameter, dy = params.barsY.diameter;
  const rows = [
    { mark: "01", dir: "X-dir", dia: dx, count: calc.n_x, shape: "Straight", len: calc.Ly_mm, total: calc.n_x * calc.Ly_mm, wt: calc.weight_x },
    { mark: "02", dir: "Y-dir", dia: dy, count: calc.n_y, shape: "Straight", len: calc.Lx_mm, total: calc.n_y * calc.Lx_mm, wt: calc.weight_y },
  ];
  const th: React.CSSProperties = { fontSize: 10.5, fontWeight: 700, color: "#C9A227", textTransform: "uppercase", letterSpacing: "0.06em", padding: "8px 12px", textAlign: "left", borderBottom: "1px solid rgba(255,255,255,0.1)", whiteSpace: "nowrap" };
  const td: React.CSSProperties = { fontSize: 12.5, padding: "9px 12px", borderBottom: "1px solid rgba(255,255,255,0.04)", fontFamily: "monospace" };
  return (
    <div>
      <div style={{ overflowX: "auto", borderRadius: 10, border: "1px solid rgba(255,255,255,0.07)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "rgba(255,255,255,0.03)" }}>
              {["Mark", "Direction", "Dia (mm)", "No.", "Shape", "Bar Length (mm)", "Total (mm)", "Weight (kg)"].map(h => (
                <th key={h} style={th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.mark}>
                <td style={{ ...td, color: "hsl(var(--primary))", fontWeight: 700 }}>{row.mark}</td>
                <td style={{ ...td, color: row.dir === "X-dir" ? "#fca5a5" : "#d8b4fe" }}>{row.dir}</td>
                <td style={{ ...td, color: "#60a5fa" }}>Ø{row.dia}</td>
                <td style={{ ...td, color: "#34d399" }}>{row.count}</td>
                <td style={{ ...td, color: "hsl(var(--muted-foreground))", fontSize: 11 }}>{row.shape}</td>
                <td style={td}>{row.len.toFixed(0)}</td>
                <td style={td}>{row.total.toFixed(0)}</td>
                <td style={{ ...td, color: "#fbbf24", fontWeight: 600 }}>{row.wt.toFixed(2)}</td>
              </tr>
            ))}
            <tr style={{ background: "rgba(201,162,39,0.05)" }}>
              <td colSpan={7} style={{ ...td, fontWeight: 700, color: "hsl(var(--primary))", textAlign: "right" }}>TOTAL STEEL WEIGHT</td>
              <td style={{ ...td, fontWeight: 800, color: "#fbbf24", fontSize: 14 }}>{calc.weight_total.toFixed(2)} kg</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
        {[
          { label: "Footing",      val: `${calc.Lx_mm}×${calc.Ly_mm}×${calc.D_mm}mm`, color: "#94a3b8" },
          { label: "As X-dir",     val: `${calc.As_x.toFixed(0)} mm²`,                  color: "#fca5a5" },
          { label: "As Y-dir",     val: `${calc.As_y.toFixed(0)} mm²`,                  color: "#d8b4fe" },
          { label: "ρ X",          val: `${(calc.rho_x * 100).toFixed(3)}%`,            color: "#60a5fa" },
          { label: "d_eff X",      val: `${calc.d_eff_x.toFixed(0)} mm`,                color: "#34d399" },
          { label: "Total weight", val: `${calc.weight_total.toFixed(1)} kg`,            color: "#fbbf24" },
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

// ─── Footing Input Panel ──────────────────────────────────────────────────────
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

export function FootingInputPanel({ params, onChange }: { params: FootingParams; onChange: (p: FootingParams) => void }) {
  const set = <K extends keyof FootingParams>(k: K, v: FootingParams[K]) => onChange({ ...params, [k]: v });
  return (
    <>
      <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: "#a5b4fc", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>COLUMN SIZE</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <NumInput label="Col b" value={params.col_b} onChange={v => set("col_b", v)} unit="cm" min={20} max={100} />
          <NumInput label="Col h" value={params.col_h} onChange={v => set("col_h", v)} unit="cm" min={20} max={100} />
        </div>
      </div>
      <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>FOOTING GEOMETRY</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <NumInput label="Lx" value={params.Lx} onChange={v => set("Lx", v)} unit="cm" min={50} max={500} step={10} />
            <NumInput label="Ly" value={params.Ly} onChange={v => set("Ly", v)} unit="cm" min={50} max={500} step={10} />
          </div>
          <NumInput label="Depth D" value={params.depth} onChange={v => set("depth", v)} unit="cm" min={30} max={120} step={5} />
          <NumInput label="Cover c" value={params.cover} onChange={v => set("cover", v)} unit="mm" min={50} max={100} step={5} />
        </div>
      </div>
      <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: "#fca5a5", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>BARS — X DIRECTION</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div>
            <label style={{ fontSize: 10, fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>Diameter</label>
            <DiaPicker value={params.barsX.diameter} onChange={d => onChange({ ...params, barsX: { ...params.barsX, diameter: d } })} color="#dc2626" />
          </div>
          <NumInput label="Spacing" value={params.barsX.spacing} onChange={v => onChange({ ...params, barsX: { ...params.barsX, spacing: v } })} unit="mm" min={80} max={300} step={25} />
        </div>
      </div>
      <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: "#d8b4fe", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>BARS — Y DIRECTION</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div>
            <label style={{ fontSize: 10, fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>Diameter</label>
            <DiaPicker value={params.barsY.diameter} onChange={d => onChange({ ...params, barsY: { ...params.barsY, diameter: d } })} color="#9333ea" />
          </div>
          <NumInput label="Spacing" value={params.barsY.spacing} onChange={v => onChange({ ...params, barsY: { ...params.barsY, spacing: v } })} unit="mm" min={80} max={300} step={25} />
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
