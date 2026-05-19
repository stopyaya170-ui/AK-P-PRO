import { useMemo, Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  CurvePath, LineCurve3, Vector3, TubeGeometry,
  EdgesGeometry, BoxGeometry as ThreeBoxGeometry,
} from "three";
import { Loader2 } from "lucide-react";
import type { ColParams, ColCalc } from "./engines";

const BAR_DIAMETERS = [6, 8, 10, 12, 16, 20, 25, 32];

// ─── Column Section 2D ────────────────────────────────────────────────────────
export function ColSection2D({ params, calc }: { params: ColParams; calc: ColCalc }) {
  const { B, H, barPos } = calc;
  const cv = params.cover, dt = params.ties.diameter, db = params.longBars.diameter;
  const PL = 60, PR = 30, PT = 30, PB = 55;
  const VW = B + PL + PR, VH = H + PT + PB;
  const bx = (x: number) => PL + x;
  const by = (y: number) => PT + H - y;
  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} style={{ width: "100%", height: "100%", maxHeight: 520 }} fontFamily="'Fira Code',monospace">
      <rect width={VW} height={VH} fill="#0d1117" />
      <defs>
        <pattern id="col-hatch" x={PL} y={PT} width="22" height="22" patternUnits="userSpaceOnUse">
          <line x1="0" y1="22" x2="22" y2="0" stroke="#1e3a5f" strokeWidth="1.3" />
          <line x1="-22" y1="22" x2="0" y2="0" stroke="#1e3a5f" strokeWidth="1.3" />
        </pattern>
        <clipPath id="col-clip"><rect x={bx(0)} y={PT} width={B} height={H} /></clipPath>
      </defs>
      <rect x={bx(0)} y={PT} width={B} height={H} fill="url(#col-hatch)" clipPath="url(#col-clip)" />
      {/* Cover lines */}
      {[cv, H - cv].map((y, i) => (
        <line key={`ch${i}`} x1={bx(0)} y1={by(y)} x2={bx(B)} y2={by(y)} stroke="#1d4ed8" strokeWidth="0.7" strokeDasharray="5 3" opacity={0.55} />
      ))}
      {[cv, B - cv].map((x, i) => (
        <line key={`cv${i}`} x1={bx(x)} y1={PT} x2={bx(x)} y2={PT + H} stroke="#1d4ed8" strokeWidth="0.7" strokeDasharray="5 3" opacity={0.55} />
      ))}
      {/* Ties */}
      <rect
        x={bx(cv + dt / 2)} y={PT + cv + dt / 2}
        width={B - 2 * cv - dt} height={H - 2 * cv - dt}
        fill="none" stroke="#22d3ee" strokeWidth={Math.max(dt, 4)} strokeLinejoin="round"
      />
      {/* Tie hook */}
      <line x1={bx(cv + dt / 2)} y1={PT + cv + dt / 2} x2={bx(cv + dt / 2 + dt * 4)} y2={PT + cv + dt / 2} stroke="#22d3ee" strokeWidth={Math.max(dt, 4)} />
      {/* Longitudinal bars */}
      {barPos.map((p, i) => (
        <g key={i}>
          <circle cx={bx(p.x)} cy={by(p.y)} r={db / 2 + 2.5} fill="#1e1b4b" />
          <circle cx={bx(p.x)} cy={by(p.y)} r={db / 2} fill="#6366f1" />
          <circle cx={bx(p.x)} cy={by(p.y)} r={db / 4} fill="#a5b4fc" opacity={0.55} />
        </g>
      ))}
      {/* Outline */}
      <rect x={bx(0)} y={PT} width={B} height={H} fill="none" stroke="#4b7099" strokeWidth="2" />
      {/* Width dim */}
      <line x1={bx(0)} y1={PT + H + 12} x2={bx(0)} y2={PT + H + 22} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={bx(B)} y1={PT + H + 12} x2={bx(B)} y2={PT + H + 22} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={bx(0)} y1={PT + H + 17} x2={bx(B)} y2={PT + H + 17} stroke="#60a5fa" strokeWidth="0.9" />
      <text x={bx(B / 2)} y={PT + H + 34} textAnchor="middle" fontSize="11" fill="#60a5fa">b = {B}mm</text>
      {/* Height dim */}
      <line x1={PL - 12} y1={PT} x2={PL - 24} y2={PT} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={PL - 12} y1={PT + H} x2={PL - 24} y2={PT + H} stroke="#60a5fa" strokeWidth="0.9" />
      <line x1={PL - 18} y1={PT} x2={PL - 18} y2={PT + H} stroke="#60a5fa" strokeWidth="0.9" />
      <text x={PL - 34} y={PT + H / 2} textAnchor="middle" fontSize="11" fill="#60a5fa"
        transform={`rotate(-90,${PL - 34},${PT + H / 2})`}>h = {H}mm</text>
      {/* Labels */}
      <text x={bx(B / 2)} y={PT - 8} textAnchor="middle" fontSize="10.5" fill="#a5b4fc">
        {params.longBars.count}Ø{db} LONG · Ø{dt}@{params.ties.spacing} TIES
      </text>
      <text x={bx(3)} y={by(H - cv / 2)} fontSize="8" fill="#60a5fa" opacity={0.7}>c={cv}mm</text>
    </svg>
  );
}

// ─── Column 3D Scene ──────────────────────────────────────────────────────────
function ColTie3D({ z, B, H, cv, r }: { z: number; B: number; H: number; cv: number; r: number }) {
  const x0 = -(B / 2 - cv - r), x1 = B / 2 - cv - r;
  const y0 = -(H / 2 - cv - r), y1 = H / 2 - cv - r;
  const geometry = useMemo(() => {
    const pts: Vector3[] = [
      new Vector3(x0, y0, z), new Vector3(x1, y0, z),
      new Vector3(x1, y1, z), new Vector3(x0, y1, z),
      new Vector3(x0, y0, z), new Vector3(x0, y0 - r * 5, z),
    ];
    const path = new CurvePath<Vector3>();
    for (let i = 0; i < pts.length - 1; i++) path.add(new LineCurve3(pts[i], pts[i + 1]));
    return new TubeGeometry(path as unknown as import("three").Curve<Vector3>, 80, r, 8, false);
  }, [x0, x1, y0, y1, z, r]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color="#22d3ee" metalness={0.55} roughness={0.4} />
    </mesh>
  );
}

function Col3DScene({ params, calc }: { params: ColParams; calc: ColCalc }) {
  const B = calc.B / 1000, H_m = calc.H / 1000, heightM = params.height;
  const rb = params.longBars.diameter / 2000, rt = params.ties.diameter / 2000;
  const cv = params.cover / 1000;
  const edgesGeo = useMemo(() => new EdgesGeometry(new ThreeBoxGeometry(B, H_m, heightM)), [B, H_m, heightM]);
  const tieSample = calc.tieZ.filter((_, i) => i % Math.max(1, Math.floor(calc.tieZ.length / 30)) === 0);
  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[3, 4, 3]} intensity={1.2} />
      <directionalLight position={[-2, 3, 1]} intensity={0.7} />
      <mesh>
        <boxGeometry args={[B, H_m, heightM]} />
        <meshStandardMaterial color="#334155" transparent opacity={0.15} depthWrite={false} />
      </mesh>
      <lineSegments geometry={edgesGeo}>
        <lineBasicMaterial color="#4b7099" transparent opacity={0.5} />
      </lineSegments>
      {/* Longitudinal bars — vertical cylinders along Z (height) */}
      {calc.barPos.map((bp, i) => {
        const x = (bp.x - calc.B / 2) / 1000;
        const y = (bp.y - calc.H / 2) / 1000;
        return (
          <mesh key={i} position={[x, y, 0]}>
            <cylinderGeometry args={[rb, rb, heightM + rb * 4, 12, 1]} />
            <meshStandardMaterial color="#6366f1" metalness={0.7} roughness={0.25} />
          </mesh>
        );
      })}
      {/* Ties — as flat rings along the column height */}
      {tieSample.map((tz, i) => (
        <ColTie3D key={i} z={(tz - params.height * 500) / 1000} B={B} H={H_m} cv={cv} r={rt} />
      ))}
      <OrbitControls makeDefault dampingFactor={0.1} />
      <gridHelper args={[Math.max(B, H_m) * 3, 10, "#1e3a5f", "#0f1f3a"]} position={[0, -H_m / 2 - 0.01, 0]} />
    </>
  );
}

export function Col3DView({ params, calc }: { params: ColParams; calc: ColCalc }) {
  return (
    <div style={{ height: "100%", minHeight: 480, borderRadius: 12, overflow: "hidden", border: "1px solid rgba(255,255,255,0.07)", position: "relative" }}>
      <Suspense fallback={
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", gap: 10, color: "hsl(var(--muted-foreground))" }}>
          <Loader2 style={{ width: 20, height: 20, animation: "spin 1s linear infinite" }} />
          <span style={{ fontSize: 13 }}>Loading 3D Engine...</span>
        </div>
      }>
        <Canvas camera={{ position: [calc.B / 500 + 1, calc.H / 500 + 0.5, params.height * 1.6], fov: 45 }}>
          <Col3DScene params={params} calc={calc} />
        </Canvas>
      </Suspense>
      <div style={{ position: "absolute", bottom: 10, left: 10, fontSize: 10, color: "rgba(255,255,255,0.35)", fontFamily: "monospace" }}>
        Drag to rotate · Scroll to zoom · Right-click to pan
      </div>
      <div style={{ position: "absolute", top: 10, right: 10, display: "flex", flexDirection: "column", gap: 4 }}>
        {[["#6366f1", "Long. bars"], ["#22d3ee", "Ties"], ["#475569", "Concrete"]].map(([c, l]) => (
          <div key={l} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "rgba(255,255,255,0.6)", background: "rgba(0,0,0,0.5)", padding: "3px 7px", borderRadius: 5 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: c }} />{l}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Column Schedule Table ─────────────────────────────────────────────────────
export function ColScheduleTable({ params, calc }: { params: ColParams; calc: ColCalc }) {
  const db = params.longBars.diameter, dt = params.ties.diameter;
  const longLen = params.height * 1000 + 2 * 12 * db;
  const tieLen = 2 * (calc.B - 2 * params.cover + calc.H - 2 * params.cover) + 8 * dt;
  const rows = [
    { mark: "01", pos: "Longitudinal", dia: db, count: params.longBars.count, shape: "Straight+Hooks", len: longLen, total: longLen * params.longBars.count, wt: calc.weight_long },
    { mark: "02", pos: "Ties",         dia: dt, count: calc.tieZ.length,       shape: "Closed Rect+Hook", len: tieLen, total: tieLen * calc.tieZ.length, wt: calc.weight_ties },
  ];
  const th: React.CSSProperties = { fontSize: 10.5, fontWeight: 700, color: "#C9A227", textTransform: "uppercase", letterSpacing: "0.06em", padding: "8px 12px", textAlign: "left", borderBottom: "1px solid rgba(255,255,255,0.1)", whiteSpace: "nowrap" };
  const td: React.CSSProperties = { fontSize: 12.5, padding: "9px 12px", borderBottom: "1px solid rgba(255,255,255,0.04)", fontFamily: "monospace" };
  return (
    <div>
      <div style={{ overflowX: "auto", borderRadius: 10, border: "1px solid rgba(255,255,255,0.07)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "rgba(255,255,255,0.03)" }}>
              {["Mark", "Position", "Dia (mm)", "No.", "Shape", "Length (mm)", "Total (mm)", "Weight (kg)"].map(h => (
                <th key={h} style={th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.mark}>
                <td style={{ ...td, color: "hsl(var(--primary))", fontWeight: 700 }}>{row.mark}</td>
                <td style={{ ...td, color: row.pos === "Ties" ? "#22d3ee" : "#a5b4fc" }}>{row.pos}</td>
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
          { label: "Ag (gross)",   val: `${(calc.Ag / 100).toFixed(0)} cm²`,     color: "#94a3b8" },
          { label: "As total",     val: `${calc.As.toFixed(0)} mm²`,              color: "#a5b4fc" },
          { label: "ρ",            val: `${(calc.rho * 100).toFixed(2)}%`,        color: "#60a5fa" },
          { label: "Pn (nominal)", val: `${calc.Pn_kN.toFixed(0)} kN`,           color: "#34d399" },
          { label: "Ties",         val: `${calc.tieZ.length} pcs`,               color: "#22d3ee" },
          { label: "Total weight", val: `${calc.weight_total.toFixed(1)} kg`,     color: "#fbbf24" },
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

// ─── Column Input Panel ────────────────────────────────────────────────────────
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

function DiaPickerCyan({ value, onChange }: { value: number; onChange: (d: number) => void }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
      {BAR_DIAMETERS.map(d => (
        <button key={d} onClick={() => onChange(d)}
          style={{
            padding: "4px 8px", borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "monospace",
            background: value === d ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.04)",
            border: value === d ? "1px solid rgba(99,102,241,0.5)" : "1px solid rgba(255,255,255,0.07)",
            color: value === d ? "#a5b4fc" : "hsl(var(--muted-foreground))",
          }}>Ø{d}</button>
      ))}
    </div>
  );
}

export function ColInputPanel({ params, onChange }: { params: ColParams; onChange: (p: ColParams) => void }) {
  const set = <K extends keyof ColParams>(k: K, v: ColParams[K]) => onChange({ ...params, [k]: v });
  return (
    <>
      <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>COLUMN GEOMETRY</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <NumInput label="Width b" value={params.b} onChange={v => set("b", v)} unit="cm" min={15} max={150} />
            <NumInput label="Depth h" value={params.h} onChange={v => set("h", v)} unit="cm" min={15} max={150} />
          </div>
          <NumInput label="Height" value={params.height} onChange={v => set("height", v)} unit="m" min={1} max={20} step={0.25} />
          <NumInput label="Cover c" value={params.cover} onChange={v => set("cover", v)} unit="mm" min={20} max={75} step={5} />
        </div>
      </div>
      <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: "#a5b4fc", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>LONG. BARS</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <NumInput label="Count" value={params.longBars.count} onChange={v => onChange({ ...params, longBars: { ...params.longBars, count: Math.max(4, Math.round(v)) } })} unit="bars" min={4} max={20} />
          <div>
            <label style={{ fontSize: 10, fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>Diameter</label>
            <DiaPickerCyan value={params.longBars.diameter} onChange={d => onChange({ ...params, longBars: { ...params.longBars, diameter: d } })} />
          </div>
        </div>
      </div>
      <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: "#22d3ee", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>TIES</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div>
            <label style={{ fontSize: 10, fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>Diameter</label>
            <DiaPickerCyan value={params.ties.diameter} onChange={d => onChange({ ...params, ties: { ...params.ties, diameter: d } })} />
          </div>
          <NumInput label="Spacing" value={params.ties.spacing} onChange={v => onChange({ ...params, ties: { ...params.ties, spacing: v } })} unit="mm" min={50} max={500} step={25} />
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
