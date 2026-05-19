import { AppLayout } from "@/components/layout/AppLayout";
import { useState, useMemo, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Download, Copy, Check, Loader2, Zap, AlertTriangle,
  CheckCircle2, XCircle, Code2, RotateCcw, Layers,
  ClipboardList, Eye, Box, FileCode,
} from "lucide-react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  CurvePath, LineCurve3, Vector3, TubeGeometry,
  EdgesGeometry, BoxGeometry as ThreeBoxGeometry,
} from "three";
import { useI18n } from "@/lib/i18n";

// ─── Sub-element modules ──────────────────────────────────────────────────────
import {
  computeColumn, DEFAULT_COL_PARAMS,
  computeSlab,   DEFAULT_SLAB_PARAMS,
  computeFooting, DEFAULT_FOOTING_PARAMS,
} from "./reinforcement/engines";
import type { ColParams, SlabParams, FootingParams } from "./reinforcement/engines";
import { ColSection2D, Col3DView, ColScheduleTable, ColInputPanel } from "./reinforcement/ColumnViews";
import { SlabSection2D, SlabElevation2D, SlabScheduleTable, SlabInputPanel } from "./reinforcement/SlabViews";
import { FootingPlan2D, FootingElevation2D, FootingScheduleTable, FootingInputPanel } from "./reinforcement/FootingViews";

// ─── Beam Types ───────────────────────────────────────────────────────────────
interface RebarGroup { diameter: number; count: number; }
interface StirrupCfg  { diameter: number; spacing: number; }
interface BeamParams {
  span: number; width: number; depth: number; cover: number;
  bottomBars: RebarGroup; topBars: RebarGroup; stirrups: StirrupCfg;
  fc: number; fy: number;
}
interface RuleCheck { rule: string; status: "ok" | "warning" | "error"; message: string; }
interface BeamCalc {
  W: number; H: number; ds: number; db_bot: number; db_top: number; cover: number;
  y_bot: number; y_top: number; d_eff: number;
  bottomBarX: number[]; topBarX: number[]; stirrupZ: number[];
  As_bot: number; As_top: number; rho_bot: number; rho_top: number;
  bar_length: number; stirrup_perimeter: number; stirrup_count: number;
  weight_bot: number; weight_top: number; weight_stir: number; weight_total: number;
  rules: RuleCheck[];
}

// ─── Beam Engine ──────────────────────────────────────────────────────────────
function computeBeam(p: BeamParams): BeamCalc {
  const W = p.width * 10, H = p.depth * 10;
  const cv = p.cover, ds = p.stirrups.diameter;
  const db_bot = p.bottomBars.diameter, db_top = p.topBars.diameter;
  const n_bot = p.bottomBars.count, n_top = p.topBars.count;
  const L = p.span * 1000;
  const y_bot = cv + ds + db_bot / 2, y_top = H - cv - ds - db_top / 2;
  const d_eff = H - cv - ds - db_bot / 2;
  const makeBarX = (n: number, dia: number): number[] => {
    const xS = cv + ds + dia / 2, xE = W - cv - ds - dia / 2;
    if (n === 1) return [W / 2];
    if (xE <= xS) return Array.from({ length: n }, () => W / 2);
    return Array.from({ length: n }, (_, i) => xS + i * (xE - xS) / (n - 1));
  };
  const bottomBarX = makeBarX(n_bot, db_bot), topBarX = makeBarX(n_top, db_top);
  const sz: number[] = [];
  const sp = p.stirrups.spacing, denseL = L / 4;
  let z = cv + ds;
  while (z <= L / 2 + sp) { sz.push(z); z += z < denseL ? sp / 2 : sp; }
  const half = [...sz];
  for (let i = half.length - 2; i >= 0; i--) sz.push(L - half[i]);
  const stirrupZ = sz.slice(0, 60);
  const As_bot = n_bot * Math.PI * (db_bot / 2) ** 2;
  const As_top = n_top * Math.PI * (db_top / 2) ** 2;
  const rho_bot = As_bot / (W * d_eff), rho_top = As_top / (W * d_eff);
  const bar_length = L + 2 * 12 * db_bot;
  const stir_outer_perim = 2 * (W - 2 * cv + H - 2 * cv);
  const stirrup_count = stirrupZ.length;
  const RHO = 7850;
  const weight_bot  = n_bot * Math.PI * (db_bot/2)**2 / 1e6 * (bar_length/1e3) * RHO;
  const weight_top  = n_top * Math.PI * (db_top/2)**2 / 1e6 * (bar_length/1e3) * RHO;
  const stir_l = stir_outer_perim + 8 * ds;
  const weight_stir = stirrup_count * Math.PI * (ds/2)**2 / 1e6 * (stir_l/1e3) * RHO;
  const weight_total = weight_bot + weight_top + weight_stir;
  const rules: RuleCheck[] = [];
  const chk = (rule: string, ok: boolean, pass: string, fail: string, s: "warning"|"error" = "error") =>
    rules.push({ rule, status: ok ? "ok" : s, message: ok ? pass : fail });
  chk("ECP 203 §6-5", H >= L/12, `d=${H}mm ≥ L/12=${(L/12).toFixed(0)}mm ✓`, `d=${H}mm < L/12=${(L/12).toFixed(0)}mm — increase depth`);
  chk("ECP 203 §6-3", W >= 200, `b=${W}mm ≥ 200mm ✓`, `b=${W}mm < 200mm min`, "warning");
  const ρmin = Math.max(0.25 * Math.sqrt(p.fc) / p.fy, 1.4 / p.fy);
  const ρmax = 0.75 * 0.85 * 0.85 * (p.fc / p.fy) * 600 / (600 + p.fy);
  chk("ACI 318 §9.6.1", rho_bot >= ρmin, `ρ=${(rho_bot*100).toFixed(3)}% ≥ ρ_min=${(ρmin*100).toFixed(3)}% ✓`, `ρ=${(rho_bot*100).toFixed(3)}% < ρ_min — increase steel`);
  chk("ACI 318 §21.2.2", rho_bot <= ρmax, `ρ=${(rho_bot*100).toFixed(3)}% ≤ ρ_max=${(ρmax*100).toFixed(3)}% ✓`, `ρ=${(rho_bot*100).toFixed(3)}% > ρ_max — over-reinforced`);
  const maxSS = Math.min(d_eff / 2, 600);
  chk("ACI 318 §9.7.6", sp <= maxSS, `s=${sp}mm ≤ d/2=${maxSS.toFixed(0)}mm ✓`, `s=${sp}mm > d/2 — reduce spacing`, "warning");
  if (n_bot > 1) {
    const clear = bottomBarX[1] - bottomBarX[0] - db_bot;
    const minClear = Math.max(25, db_bot, 33);
    chk("ACI 318 §25.2.1", clear >= minClear, `Clear ${clear.toFixed(0)}mm ≥ min ${minClear}mm ✓`, `Clear ${clear.toFixed(0)}mm < min — honeycombing risk`, "warning");
  }
  return { W, H, ds, db_bot, db_top, cover: cv, y_bot, y_top, d_eff, bottomBarX, topBarX, stirrupZ, As_bot, As_top, rho_bot, rho_top, bar_length, stirrup_perimeter: stir_outer_perim, stirrup_count, weight_bot, weight_top, weight_stir, weight_total, rules };
}

// ─── Beam Section 2D ─────────────────────────────────────────────────────────
function Section2D({ params, calc }: { params: BeamParams; calc: BeamCalc }) {
  const { W, H, cover: cv, ds, db_bot, db_top, y_bot, y_top, bottomBarX, topBarX } = calc;
  const PL = 68, PR = 30, PT = 28, PB = 60;
  const VW = W + PL + PR, VH = H + PT + PB;
  const bx = (x: number) => PL + x;
  const by = (y: number) => PT + H - y;
  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} style={{ width: "100%", height: "100%", maxHeight: 540 }} fontFamily="'Fira Code',monospace">
      <rect width={VW} height={VH} fill="#0d1117" />
      <defs>
        <pattern id="sc-hatch" x={PL} y={PT} width="22" height="22" patternUnits="userSpaceOnUse">
          <line x1="0" y1="22" x2="22" y2="0" stroke="#1e3a5f" strokeWidth="1.3" />
          <line x1="-22" y1="22" x2="0" y2="0" stroke="#1e3a5f" strokeWidth="1.3" />
        </pattern>
        <clipPath id="sc-clip"><rect x={bx(0)} y={PT} width={W} height={H} /></clipPath>
      </defs>
      <rect x={bx(0)} y={PT} width={W} height={H} fill="url(#sc-hatch)" clipPath="url(#sc-clip)" />
      {[cv, H - cv].map(y => <line key={y} x1={bx(0)} y1={by(y)} x2={bx(W)} y2={by(y)} stroke="#1d4ed8" strokeWidth="0.7" strokeDasharray="5 3" opacity={0.55} />)}
      {[cv, W - cv].map(x => <line key={x} x1={bx(x)} y1={PT} x2={bx(x)} y2={PT + H} stroke="#1d4ed8" strokeWidth="0.7" strokeDasharray="5 3" opacity={0.55} />)}
      <rect x={bx(cv + ds / 2)} y={PT + cv + ds / 2} width={W - 2 * cv - ds} height={H - 2 * cv - ds} fill="none" stroke="#f97316" strokeWidth={Math.max(ds, 5)} strokeLinejoin="round" />
      <line x1={bx(cv + ds / 2)} y1={PT + cv + ds / 2} x2={bx(cv + ds / 2)} y2={PT + cv + ds / 2 + ds * 5} stroke="#f97316" strokeWidth={Math.max(ds, 5)} />
      {bottomBarX.map((x, i) => (<g key={`b${i}`}><circle cx={bx(x)} cy={by(y_bot)} r={db_bot/2+2} fill="#450a0a"/><circle cx={bx(x)} cy={by(y_bot)} r={db_bot/2} fill="#dc2626"/><circle cx={bx(x)} cy={by(y_bot)} r={db_bot/4} fill="#fca5a5" opacity={0.5}/></g>))}
      {topBarX.map((x, i) => (<g key={`t${i}`}><circle cx={bx(x)} cy={by(y_top)} r={db_top/2+2} fill="#450a0a"/><circle cx={bx(x)} cy={by(y_top)} r={db_top/2} fill="#dc2626"/><circle cx={bx(x)} cy={by(y_top)} r={db_top/4} fill="#fca5a5" opacity={0.5}/></g>))}
      <rect x={bx(0)} y={PT} width={W} height={H} fill="none" stroke="#4b7099" strokeWidth="2" />
      <line x1={bx(0)} y1={PT+H+12} x2={bx(0)} y2={PT+H+22} stroke="#60a5fa" strokeWidth="0.9"/><line x1={bx(W)} y1={PT+H+12} x2={bx(W)} y2={PT+H+22} stroke="#60a5fa" strokeWidth="0.9"/><line x1={bx(0)} y1={PT+H+17} x2={bx(W)} y2={PT+H+17} stroke="#60a5fa" strokeWidth="0.9"/>
      <text x={bx(W/2)} y={PT+H+34} textAnchor="middle" fontSize="11" fill="#60a5fa">b = {W}mm</text>
      <line x1={PL-12} y1={PT} x2={PL-24} y2={PT} stroke="#60a5fa" strokeWidth="0.9"/><line x1={PL-12} y1={PT+H} x2={PL-24} y2={PT+H} stroke="#60a5fa" strokeWidth="0.9"/><line x1={PL-18} y1={PT} x2={PL-18} y2={PT+H} stroke="#60a5fa" strokeWidth="0.9"/>
      <text x={PL-34} y={PT+H/2} textAnchor="middle" fontSize="11" fill="#60a5fa" transform={`rotate(-90,${PL-34},${PT+H/2})`}>h = {H}mm</text>
      <text x={bx(W+5)} y={by(0)} fontSize="8" fill="#a78bfa">d={calc.d_eff.toFixed(0)}mm</text>
      <text x={bx(W/2)} y={by(y_bot)+db_bot/2+15} textAnchor="middle" fontSize="10.5" fill="#fca5a5">{params.bottomBars.count}Ø{params.bottomBars.diameter} BOT</text>
      <text x={bx(W/2)} y={by(y_top)-db_top/2-9} textAnchor="middle" fontSize="10.5" fill="#fca5a5">{params.topBars.count}Ø{params.topBars.diameter} TOP</text>
      <text x={bx(3)} y={by(H-cv/2)} fontSize="8" fill="#60a5fa" opacity={0.7}>c={cv}mm</text>
      <text x={bx(W-cv-ds-2)} y={PT+cv+ds/2-4} textAnchor="end" fontSize="9" fill="#fb923c">Ø{ds}</text>
    </svg>
  );
}

// ─── Beam Elevation 2D ────────────────────────────────────────────────────────
function Elevation2D({ params, calc }: { params: BeamParams; calc: BeamCalc }) {
  const { H, cover: cv, ds, db_bot, db_top, y_bot, y_top, stirrupZ } = calc;
  const L = params.span * 1000;
  const PL = 30, PR = 20, PT = 25, PB = 45;
  const ex = (z: number) => PL + z, ey = (y: number) => PT + H - y;
  const maxS = 40;
  const stirs = stirrupZ.length <= maxS ? stirrupZ : stirrupZ.filter((_, i) => i % Math.ceil(stirrupZ.length / maxS) === 0);
  return (
    <svg viewBox={`0 0 ${L+PL+PR} ${H+PT+PB}`} style={{ width: "100%", height: "auto", maxHeight: 320 }} fontFamily="'Fira Code',monospace">
      <rect width={L+PL+PR} height={H+PT+PB} fill="#0d1117" />
      <defs>
        <pattern id="el-hatch" x={PL} y={PT} width="28" height="28" patternUnits="userSpaceOnUse"><line x1="0" y1="28" x2="28" y2="0" stroke="#1e3a5f" strokeWidth="1.2" /></pattern>
        <clipPath id="el-clip"><rect x={ex(0)} y={PT} width={L} height={H} /></clipPath>
      </defs>
      <rect x={ex(0)} y={PT} width={L} height={H} fill="url(#el-hatch)" clipPath="url(#el-clip)" />
      <rect x={ex(0)} y={PT} width={L} height={H} fill="none" stroke="#4b7099" strokeWidth="2" />
      {stirs.map((z, i) => <rect key={i} x={ex(z)-ds/2} y={PT+cv} width={Math.max(ds,4)} height={H-2*cv} fill="#f97316" opacity={0.6} />)}
      <line x1={ex(cv+ds)} y1={ey(y_bot)} x2={ex(L-cv-ds)} y2={ey(y_bot)} stroke="#dc2626" strokeWidth={Math.max(db_bot*0.7,3)} />
      <line x1={ex(cv+ds)} y1={ey(y_top)} x2={ex(L-cv-ds)} y2={ey(y_top)} stroke="#dc2626" strokeWidth={Math.max(db_top*0.7,2.5)} />
      {[cv+ds, L-cv-ds].map((x, s) => <line key={s} x1={ex(x)} y1={ey(y_bot)-db_bot/2} x2={ex(x)} y2={ey(y_bot)+db_bot*5} stroke="#ef4444" strokeWidth={Math.max(db_bot*0.5,2)} strokeLinecap="round" />)}
      <text x={ex(L*0.12)} y={ey(y_bot)+db_bot/2+15} fontSize="15" fill="#fca5a5">{params.bottomBars.count}Ø{params.bottomBars.diameter} BOT</text>
      <text x={ex(L*0.12)} y={ey(y_top)-db_top/2-6} fontSize="15" fill="#fca5a5">{params.topBars.count}Ø{params.topBars.diameter} TOP</text>
      <text x={ex(L/2)} y={PT+H/2+6} textAnchor="middle" fontSize="14" fill="#fb923c" opacity={0.75}>Ø{params.stirrups.diameter}@{params.stirrups.spacing}</text>
      <line x1={ex(0)} y1={PT+H+18} x2={ex(L)} y2={PT+H+18} stroke="#60a5fa" strokeWidth="1.5"/>
      <line x1={ex(0)} y1={PT+H+10} x2={ex(0)} y2={PT+H+26} stroke="#60a5fa" strokeWidth="1.5"/>
      <line x1={ex(L)} y1={PT+H+10} x2={ex(L)} y2={PT+H+26} stroke="#60a5fa" strokeWidth="1.5"/>
      <text x={ex(L/2)} y={PT+H+40} textAnchor="middle" fontSize="16" fill="#60a5fa">L = {params.span}m = {L}mm</text>
    </svg>
  );
}

// ─── Beam 3D ──────────────────────────────────────────────────────────────────
function Stirrup3D({ z, W, H, cv, r }: { z: number; W: number; H: number; cv: number; r: number }) {
  const x0 = -(W/2-cv-r), x1 = W/2-cv-r, y0 = -(H/2-cv-r), y1 = H/2-cv-r;
  const geometry = useMemo(() => {
    const pts: Vector3[] = [new Vector3(x0,y0,z),new Vector3(x1,y0,z),new Vector3(x1,y1,z),new Vector3(x0,y1,z),new Vector3(x0,y0,z),new Vector3(x0,y0-r*5,z)];
    const path = new CurvePath<Vector3>();
    for (let i=0;i<pts.length-1;i++) path.add(new LineCurve3(pts[i],pts[i+1]));
    return new TubeGeometry(path as unknown as import("three").Curve<Vector3>,80,r,8,false);
  },[x0,x1,y0,y1,z,r]);
  return <mesh geometry={geometry}><meshStandardMaterial color="#f97316" metalness={0.55} roughness={0.4}/></mesh>;
}
function Beam3DScene({ params, calc }: { params: BeamParams; calc: BeamCalc }) {
  const W=calc.W/1000,H=calc.H/1000,L=params.span;
  const rb=calc.db_bot/2000,rt=calc.db_top/2000,rs=calc.ds/2000,cv=calc.cover/1000;
  const edgesGeo=useMemo(()=>new EdgesGeometry(new ThreeBoxGeometry(W,H,L)),[W,H,L]);
  return (<>
    <ambientLight intensity={0.5}/><pointLight position={[3,4,3]} intensity={1.2}/><directionalLight position={[-2,3,1]} intensity={0.7}/>
    <mesh><boxGeometry args={[W,H,L]}/><meshStandardMaterial color="#334155" transparent opacity={0.18} depthWrite={false}/></mesh>
    <lineSegments geometry={edgesGeo}><lineBasicMaterial color="#4b7099" transparent opacity={0.5}/></lineSegments>
    {calc.bottomBarX.map((bx_mm,i)=>{const x=(bx_mm-calc.W/2)/1000,y=(calc.y_bot-calc.H/2)/1000;return(<mesh key={`b${i}`} position={[x,y,0]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[rb,rb,L+rb*6,14,1]}/><meshStandardMaterial color="#dc2626" metalness={0.75} roughness={0.25}/></mesh>);})}
    {calc.topBarX.map((bx_mm,i)=>{const x=(bx_mm-calc.W/2)/1000,y=(calc.y_top-calc.H/2)/1000;return(<mesh key={`t${i}`} position={[x,y,0]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[rt,rt,L+rt*6,14,1]}/><meshStandardMaterial color="#dc2626" metalness={0.75} roughness={0.25}/></mesh>);})}
    {calc.stirrupZ.slice(0,40).map((sz_mm,i)=><Stirrup3D key={`s${i}`} z={(sz_mm-params.span*500)/1000} W={W} H={H} cv={cv} r={rs}/>)}
    <OrbitControls makeDefault dampingFactor={0.1}/>
    <gridHelper args={[Math.max(L,W)*2,10,"#1e3a5f","#0f1f3a"]} position={[0,-H/2-0.01,0]}/>
  </>);
}

// ─── Beam Schedule ────────────────────────────────────────────────────────────
function ScheduleTable({ params, calc }: { params: BeamParams; calc: BeamCalc }) {
  const rows = [
    {mark:"01",pos:"Bottom",dia:calc.db_bot,count:params.bottomBars.count,shape:"Straight+Hooks",length:calc.bar_length,total:calc.bar_length*params.bottomBars.count,weight:calc.weight_bot},
    {mark:"02",pos:"Top",   dia:calc.db_top,count:params.topBars.count,   shape:"Straight+Hooks",length:calc.bar_length,total:calc.bar_length*params.topBars.count,   weight:calc.weight_top},
    {mark:"03",pos:"Stirrup",dia:calc.ds,    count:calc.stirrup_count,    shape:"Closed Rect+Hook",length:calc.stirrup_perimeter+8*calc.ds,total:(calc.stirrup_perimeter+8*calc.ds)*calc.stirrup_count,weight:calc.weight_stir},
  ];
  const th: React.CSSProperties = {fontSize:10.5,fontWeight:700,color:"#C9A227",textTransform:"uppercase",letterSpacing:"0.06em",padding:"8px 12px",textAlign:"left",borderBottom:"1px solid rgba(255,255,255,0.1)",whiteSpace:"nowrap"};
  const td: React.CSSProperties = {fontSize:12.5,color:"hsl(var(--foreground))",padding:"9px 12px",borderBottom:"1px solid rgba(255,255,255,0.04)",fontFamily:"monospace"};
  const tagStyle=(pos:string):React.CSSProperties=>({padding:"2px 8px",borderRadius:6,fontSize:11,fontWeight:700,background:pos==="Stirrup"?"rgba(249,115,22,0.1)":"rgba(220,38,38,0.1)",color:pos==="Stirrup"?"#fb923c":"#fca5a5",border:`1px solid ${pos==="Stirrup"?"rgba(249,115,22,0.3)":"rgba(220,38,38,0.25)"}`});
  return (<div>
    <div style={{overflowX:"auto",borderRadius:10,border:"1px solid rgba(255,255,255,0.07)"}}>
      <table style={{width:"100%",borderCollapse:"collapse"}}>
        <thead><tr style={{background:"rgba(255,255,255,0.03)"}}>{["Mark","Position","Dia (mm)","No.","Shape","Length (mm)","Total (mm)","Weight (kg)"].map(h=><th key={h} style={th}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(row=>(<tr key={row.mark}>
            <td style={{...td,color:"hsl(var(--primary))",fontWeight:700}}>{row.mark}</td>
            <td style={td}><span style={tagStyle(row.pos)}>{row.pos}</span></td>
            <td style={{...td,color:"#60a5fa"}}>Ø{row.dia}</td>
            <td style={{...td,color:"#34d399"}}>{row.count}</td>
            <td style={{...td,color:"hsl(var(--muted-foreground))",fontSize:11}}>{row.shape}</td>
            <td style={td}>{row.length.toFixed(0)}</td><td style={td}>{row.total.toFixed(0)}</td>
            <td style={{...td,color:"#fbbf24",fontWeight:600}}>{row.weight.toFixed(2)}</td>
          </tr>))}
          <tr style={{background:"rgba(201,162,39,0.05)"}}><td colSpan={7} style={{...td,fontWeight:700,color:"hsl(var(--primary))",textAlign:"right"}}>TOTAL STEEL WEIGHT</td><td style={{...td,fontWeight:800,color:"#fbbf24",fontSize:14}}>{calc.weight_total.toFixed(2)} kg</td></tr>
        </tbody>
      </table>
    </div>
    <div style={{display:"flex",gap:12,flexWrap:"wrap",marginTop:16}}>
      {[{label:"As bottom",val:`${calc.As_bot.toFixed(0)} mm²`,color:"#fca5a5"},{label:"As top",val:`${calc.As_top.toFixed(0)} mm²`,color:"#fca5a5"},{label:"ρ bottom",val:`${(calc.rho_bot*100).toFixed(3)}%`,color:"#60a5fa"},{label:"d effective",val:`${calc.d_eff.toFixed(0)} mm`,color:"#34d399"},{label:"Stirrups",val:`${calc.stirrup_count} pcs`,color:"#fb923c"},{label:"Total weight",val:`${calc.weight_total.toFixed(1)} kg`,color:"#fbbf24"}].map(({label,val,color})=>(
        <div key={label} style={{padding:"8px 14px",borderRadius:8,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)"}}>
          <p style={{fontSize:10,color:"hsl(var(--muted-foreground))",marginBottom:2}}>{label}</p>
          <p style={{fontSize:13,fontWeight:700,color,fontFamily:"monospace"}}>{val}</p>
        </div>
      ))}
    </div>
  </div>);
}

// ─── DXF ──────────────────────────────────────────────────────────────────────
function generateDXF(p: BeamParams, c: BeamCalc): string {
  const L: string[] = [];
  const g = (...a: (string|number)[]) => { for (let i=0;i<a.length;i+=2){L.push(String(a[i]));L.push(String(a[i+1]));} };
  g(0,"SECTION",2,"HEADER",9,"$ACADVER",1,"AC1015",9,"$INSUNITS",70,4,0,"ENDSEC");
  g(0,"SECTION",2,"TABLES",0,"TABLE",2,"LAYER",70,7);
  ([ ["CONCRETE",3],["REBAR",1],["STIRRUP",2],["DIM",5],["TEXT",7],["COVER",8] ] as [string,number][]).forEach(([n,cl])=>g(0,"LAYER",2,n,70,0,62,cl,6,"CONTINUOUS"));
  g(0,"ENDTAB",0,"ENDSEC",0,"SECTION",2,"ENTITIES");
  const vert=(pts:[number,number][])=>pts.forEach(([x,y])=>g(10,x.toFixed(2),20,y.toFixed(2)));
  g(0,"LWPOLYLINE",8,"CONCRETE",90,4,70,1); vert([[0,0],[c.W,0],[c.W,c.H],[0,c.H]]);
  const [sx,sy,sw,sh]=[c.cover+c.ds/2,c.cover+c.ds/2,c.W-2*c.cover-c.ds,c.H-2*c.cover-c.ds];
  g(0,"LWPOLYLINE",8,"STIRRUP",90,4,70,1); vert([[sx,sy],[sx+sw,sy],[sx+sw,sy+sh],[sx,sy+sh]]);
  c.bottomBarX.forEach(x=>g(0,"CIRCLE",8,"REBAR",10,x.toFixed(2),20,c.y_bot.toFixed(2),30,"0.0",40,(c.db_bot/2).toFixed(2)));
  c.topBarX.forEach(x=>g(0,"CIRCLE",8,"REBAR",10,x.toFixed(2),20,c.y_top.toFixed(2),30,"0.0",40,(c.db_top/2).toFixed(2)));
  g(0,"LINE",8,"COVER",6,"DASHED",10,"0.0",20,c.cover.toFixed(2),11,c.W.toFixed(2),21,c.cover.toFixed(2));
  g(0,"LINE",8,"COVER",6,"DASHED",10,"0.0",20,(c.H-c.cover).toFixed(2),11,c.W.toFixed(2),21,(c.H-c.cover).toFixed(2));
  g(0,"LINE",8,"DIM",10,"0.0",20,"-20.00",11,c.W.toFixed(2),21,"-20.00");
  const addT=(x:number,y:number,h:number,txt:string,lay="TEXT")=>g(0,"TEXT",8,lay,10,x.toFixed(2),20,y.toFixed(2),40,h,1,txt);
  addT(c.W/2,c.y_bot-18,10,`${p.bottomBars.count}O${p.bottomBars.diameter} BOT`);
  addT(c.W/2,c.y_top+7,10,`${p.topBars.count}O${p.topBars.diameter} TOP`);
  addT(c.W/2,-28,12,`BEAM ${p.width}x${p.depth}cm - L=${p.span}m`);
  addT(c.W/2,-42,10,`Stir: O${p.stirrups.diameter}@${p.stirrups.spacing}  fc=${p.fc}MPa  fy=${p.fy}MPa`);
  g(0,"ENDSEC",0,"EOF");
  return L.join("\n");
}

// ─── Shared Helpers ───────────────────────────────────────────────────────────
function NumInput({ label, value, onChange, unit, min, max, step }: {
  label: string; value: number; onChange: (v: number) => void;
  unit: string; min?: number; max?: number; step?: number;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={{ fontSize: 10, fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</label>
      <div style={{ display: "flex", alignItems: "center", gap: 0, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8 }}>
        <input type="number" value={value} onChange={e => onChange(Math.max(min ?? 0, Math.min(max ?? Infinity, parseFloat(e.target.value) || 0)))} min={min} max={max} step={step ?? 1}
          style={{ flex: 1, background: "none", border: "none", outline: "none", color: "hsl(var(--foreground))", fontSize: 13, fontWeight: 600, padding: "7px 10px", fontFamily: "monospace", minWidth: 0 }} />
        <span style={{ fontSize: 10.5, color: "hsl(var(--primary))", padding: "0 8px", borderLeft: "1px solid rgba(255,255,255,0.06)", flexShrink: 0 }}>{unit}</span>
      </div>
    </div>
  );
}

const BAR_DIAMETERS = [6, 8, 10, 12, 16, 20, 25, 32];
function DiameterPicker({ value, onChange }: { value: number; onChange: (d: number) => void }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
      {BAR_DIAMETERS.map(d => (
        <button key={d} onClick={() => onChange(d)}
          style={{ padding: "4px 8px", borderRadius: 6, fontSize: 11, fontWeight: 700, background: value === d ? "rgba(220,38,38,0.15)" : "rgba(255,255,255,0.04)", border: value === d ? "1px solid rgba(220,38,38,0.5)" : "1px solid rgba(255,255,255,0.07)", color: value === d ? "#fca5a5" : "hsl(var(--muted-foreground))", cursor: "pointer", fontFamily: "monospace" }}>Ø{d}</button>
      ))}
    </div>
  );
}

// ─── Element Types ────────────────────────────────────────────────────────────
type ElementType = "beam" | "column" | "slab" | "footing";

const ELEMENT_TYPES: { id: ElementType; labelEn: string; labelAr: string; accent: string }[] = [
  { id: "beam",    labelEn: "Beam",    labelAr: "كمرة",  accent: "#dc2626" },
  { id: "column",  labelEn: "Column",  labelAr: "عمود",  accent: "#6366f1" },
  { id: "slab",    labelEn: "Slab",    labelAr: "بلاطة", accent: "#9333ea" },
  { id: "footing", labelEn: "Footing", labelAr: "أساس",  accent: "#d97706" },
];

const DEFAULT_BEAM_PARAMS: BeamParams = {
  span: 5, width: 25, depth: 60, cover: 25,
  bottomBars: { diameter: 16, count: 4 },
  topBars: { diameter: 12, count: 2 },
  stirrups: { diameter: 8, spacing: 150 },
  fc: 25, fy: 360,
};

// ─── Rules Panel (shared) ─────────────────────────────────────────────────────
function RulesPanel({ rules, label }: { rules: RuleCheck[]; label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ padding: "12px 16px", borderRadius: 10, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", marginBottom: 4 }}>
        <p style={{ fontSize: 11.5, color: "hsl(var(--muted-foreground))", lineHeight: 1.6 }}>{label}</p>
      </div>
      {rules.map((r, i) => (
        <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
          style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "12px 14px", borderRadius: 10, background: r.status === "ok" ? "rgba(34,197,94,0.04)" : r.status === "warning" ? "rgba(245,158,11,0.05)" : "rgba(239,68,68,0.06)", border: `1px solid ${r.status === "ok" ? "rgba(34,197,94,0.15)" : r.status === "warning" ? "rgba(245,158,11,0.2)" : "rgba(239,68,68,0.2)"}` }}>
          {r.status === "ok" ? <CheckCircle2 style={{ width: 16, height: 16, color: "#22c55e", flexShrink: 0, marginTop: 1 }} /> : r.status === "warning" ? <AlertTriangle style={{ width: 16, height: 16, color: "#f59e0b", flexShrink: 0, marginTop: 1 }} /> : <XCircle style={{ width: 16, height: 16, color: "#ef4444", flexShrink: 0, marginTop: 1 }} />}
          <div>
            <p style={{ fontSize: 10.5, fontWeight: 700, color: "hsl(var(--primary))", marginBottom: 2, fontFamily: "monospace" }}>{r.rule}</p>
            <p style={{ fontSize: 12.5, color: r.status === "ok" ? "hsl(var(--foreground))" : r.status === "warning" ? "#fcd34d" : "#fca5a5", lineHeight: 1.5 }}>{r.message}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
type BeamTabId    = "section" | "elevation" | "3d" | "schedule" | "rules" | "lisp";
type ColTabId     = "section" | "3d" | "schedule" | "rules";
type SlabTabId    = "section" | "elevation" | "schedule" | "rules";
type FootingTabId = "plan" | "elevation" | "schedule" | "rules";
type AnyTabId     = BeamTabId | ColTabId | SlabTabId | FootingTabId;

export default function ReinforcementViewer() {
  const { lang } = useI18n();

  // Element type
  const [elementType, setElementType] = useState<ElementType>("beam");

  // Per-element params
  const [beamParams, setBeamParams] = useState<BeamParams>(DEFAULT_BEAM_PARAMS);
  const [colParams,  setColParams]  = useState<ColParams>(DEFAULT_COL_PARAMS);
  const [slabParams, setSlabParams] = useState<SlabParams>(DEFAULT_SLAB_PARAMS);
  const [footParams, setFootParams] = useState<FootingParams>(DEFAULT_FOOTING_PARAMS);

  // Tabs per element
  const [beamTab,    setBeamTab]    = useState<BeamTabId>("section");
  const [colTab,     setColTab]     = useState<ColTabId>("section");
  const [slabTab,    setSlabTab]    = useState<SlabTabId>("section");
  const [footTab,    setFootTab]    = useState<FootingTabId>("plan");

  // LISP state (beam only)
  const [copied, setCopied] = useState(false);
  const [lispCode, setLispCode] = useState("");
  const [lispLoading, setLispLoading] = useState(false);

  // Calcs
  const beamCalc = useMemo(() => computeBeam(beamParams), [beamParams]);
  const colCalc  = useMemo(() => computeColumn(colParams),  [colParams]);
  const slabCalc = useMemo(() => computeSlab(slabParams),   [slabParams]);
  const footCalc = useMemo(() => computeFooting(footParams), [footParams]);

  // Active rules for badge
  const activeRules = elementType === "beam" ? beamCalc.rules : elementType === "column" ? colCalc.rules : elementType === "slab" ? slabCalc.rules : footCalc.rules;
  const errCount  = activeRules.filter(r => r.status === "error").length;
  const warnCount = activeRules.filter(r => r.status === "warning").length;
  const okCount   = activeRules.filter(r => r.status === "ok").length;

  // Beam helpers
  const setB = <K extends keyof BeamParams>(key: K, val: BeamParams[K]) => setBeamParams(p => ({ ...p, [key]: val }));
  const setBot = (k: keyof RebarGroup, v: number) => setBeamParams(p => ({ ...p, bottomBars: { ...p.bottomBars, [k]: v } }));
  const setTop = (k: keyof RebarGroup, v: number) => setBeamParams(p => ({ ...p, topBars: { ...p.topBars, [k]: v } }));
  const setStir = (k: keyof StirrupCfg, v: number) => setBeamParams(p => ({ ...p, stirrups: { ...p.stirrups, [k]: v } }));

  const downloadDXF = () => {
    const txt = generateDXF(beamParams, beamCalc);
    const blob = new Blob([txt], { type: "application/dxf" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `beam_${beamParams.width}x${beamParams.depth}_L${beamParams.span}m.dxf`; a.click();
  };

  const generateLisp = async () => {
    setLispLoading(true); setLispCode(""); setBeamTab("lisp");
    const userPrompt = `Draw a complete reinforced concrete beam section and elevation:\n- Section: ${beamParams.width}cm × ${beamParams.depth}cm\n- Span: ${beamParams.span}m\n- Bottom bars: ${beamParams.bottomBars.count}Ø${beamParams.bottomBars.diameter}\n- Top bars: ${beamParams.topBars.count}Ø${beamParams.topBars.diameter}\n- Stirrups: Ø${beamParams.stirrups.diameter}@${beamParams.stirrups.spacing}mm\n- Cover: ${beamParams.cover}mm\n- fc=${beamParams.fc}MPa, fy=${beamParams.fy}MPa`;
    const systemPrompt = `You are an expert AutoLISP developer for structural engineering CAD automation. Generate COMPLETE, EXECUTABLE AutoLISP code for the beam described. Output ONLY raw .lsp code — no markdown, no explanations.`;
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/openai/lisp/generate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ systemPrompt, userPrompt, element: "beam", scriptType: "autolisp" }) });
      if (!res.ok) throw new Error(`${res.status}`);
      const reader = res.body!.getReader(); const dec = new TextDecoder(); let full = "";
      while (true) {
        const { done, value } = await reader.read(); if (done) break;
        for (const line of dec.decode(value).split("\n")) {
          if (!line.startsWith("data: ")) continue;
          try { const d = JSON.parse(line.slice(6)) as { content?: string }; if (d.content) full += d.content; } catch {}
        }
      }
      const fence = full.match(/```[\w-]*\n([\s\S]*?)```/);
      setLispCode(fence ? fence[1] : full.replace(/```[\w.-]*\n?/g,"").trim());
    } catch (e) { setLispCode(`; Error: ${e instanceof Error ? e.message : "Unknown"}`); }
    finally { setLispLoading(false); }
  };

  const downloadLisp = () => {
    if (!lispCode) return;
    const blob = new Blob([lispCode], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `beam_${beamParams.width}x${beamParams.depth}_L${beamParams.span}m.lsp`; a.click();
  };

  // Stats bar config per element
  const statsChips = elementType === "beam"
    ? [{ label: "Weight", val: `${beamCalc.weight_total.toFixed(1)} kg`, color: "#fbbf24" }, { label: "ρ bot", val: `${(beamCalc.rho_bot*100).toFixed(3)}%`, color: "#60a5fa" }, { label: "d eff", val: `${beamCalc.d_eff.toFixed(0)}mm`, color: "#34d399" }]
    : elementType === "column"
    ? [{ label: "Weight", val: `${colCalc.weight_total.toFixed(1)} kg`, color: "#fbbf24" }, { label: "ρ", val: `${(colCalc.rho*100).toFixed(2)}%`, color: "#a5b4fc" }, { label: "Pn", val: `${colCalc.Pn_kN.toFixed(0)} kN`, color: "#34d399" }]
    : elementType === "slab"
    ? [{ label: "Steel/m²", val: `${slabCalc.weight_total_m2.toFixed(1)} kg`, color: "#fbbf24" }, { label: "ρ bot", val: `${(slabCalc.rho_bot*100).toFixed(3)}%`, color: "#d8b4fe" }, { label: "d eff", val: `${slabCalc.d_eff}mm`, color: "#34d399" }]
    : [{ label: "Weight", val: `${footCalc.weight_total.toFixed(1)} kg`, color: "#fbbf24" }, { label: "ρ X", val: `${(footCalc.rho_x*100).toFixed(3)}%`, color: "#fca5a5" }, { label: "ρ Y", val: `${(footCalc.rho_y*100).toFixed(3)}%`, color: "#d8b4fe" }];

  const statsLabel = elementType === "beam"
    ? `${beamParams.width}×${beamParams.depth}cm — L=${beamParams.span}m`
    : elementType === "column"
    ? `${colParams.b}×${colParams.h}cm — H=${colParams.height}m`
    : elementType === "slab"
    ? `h=${slabParams.thickness}cm — L=${slabParams.span}m`
    : `${footParams.Lx}×${footParams.Ly}×${footParams.depth}cm`;

  // Tab configs
  const beamTabs: { id: BeamTabId; en: string; ar: string; icon: React.FC<{style?: React.CSSProperties}> }[] = [
    { id: "section",   en: "Section",   ar: "القطاع",       icon: Layers },
    { id: "elevation", en: "Elevation", ar: "المنظر",       icon: Box },
    { id: "3d",        en: "3D View",   ar: "ثلاثي",        icon: Eye },
    { id: "schedule",  en: "Schedule",  ar: "الجدول",       icon: ClipboardList },
    { id: "rules",     en: "Rules",     ar: "الكود",        icon: AlertTriangle },
    { id: "lisp",      en: "AutoLISP",  ar: "أوتوليسب",    icon: Code2 },
  ];
  const colTabs: { id: ColTabId; en: string; ar: string; icon: React.FC<{style?: React.CSSProperties}> }[] = [
    { id: "section",  en: "Section",  ar: "القطاع",  icon: Layers },
    { id: "3d",       en: "3D View",  ar: "ثلاثي",   icon: Eye },
    { id: "schedule", en: "Schedule", ar: "الجدول",  icon: ClipboardList },
    { id: "rules",    en: "Rules",    ar: "الكود",   icon: AlertTriangle },
  ];
  const slabTabs: { id: SlabTabId; en: string; ar: string; icon: React.FC<{style?: React.CSSProperties}> }[] = [
    { id: "section",   en: "Section",   ar: "القطاع",  icon: Layers },
    { id: "elevation", en: "Elevation", ar: "المنظر",  icon: Box },
    { id: "schedule",  en: "Schedule",  ar: "الجدول",  icon: ClipboardList },
    { id: "rules",     en: "Rules",     ar: "الكود",   icon: AlertTriangle },
  ];
  const footTabs: { id: FootingTabId; en: string; ar: string; icon: React.FC<{style?: React.CSSProperties}> }[] = [
    { id: "plan",      en: "Plan View", ar: "مسقط",   icon: Layers },
    { id: "elevation", en: "Section",   ar: "قطاع",   icon: Box },
    { id: "schedule",  en: "Schedule",  ar: "الجدول", icon: ClipboardList },
    { id: "rules",     en: "Rules",     ar: "الكود",  icon: AlertTriangle },
  ];

  const activeEl = ELEMENT_TYPES.find(e => e.id === elementType)!;

  const Disclaimer = () => (
    <div style={{ padding: "5px 20px", background: "rgba(245,158,11,0.05)", borderBottom: "1px solid rgba(245,158,11,0.10)", display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
      <AlertTriangle style={{ width: 10, height: 10, color: "rgba(251,191,36,0.6)", flexShrink: 0 }} />
      <p style={{ fontSize: 9.5, color: "rgba(251,191,36,0.65)", margin: 0 }}>
        {lang === "ar" ? "النتائج للأغراض المرجعية فقط. يجب التحقق من جميع الحسابات من قِبل مهندس مرخص قبل التنفيذ." : "Results are for reference only. Always verify with a licensed structural engineer before construction."}
      </p>
    </div>
  );

  return (
    <AppLayout>
      <div style={{ display: "flex", height: "calc(100vh - var(--navbar-h))", overflow: "hidden" }}>

        {/* ── Left: Input Panel ─────────────────────────────── */}
        <div style={{ width: 288, flexShrink: 0, display: "flex", flexDirection: "column", borderInlineEnd: "1px solid rgba(255,255,255,0.06)", overflowY: "auto" }}>

          {/* Header */}
          <div style={{ padding: "14px 16px 10px", borderBottom: "1px solid rgba(255,255,255,0.05)", flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: `${activeEl.accent}20`, border: `1px solid ${activeEl.accent}50`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Layers style={{ width: 14, height: 14, color: activeEl.accent }} />
              </div>
              <div>
                <p style={{ fontSize: 13, fontWeight: 800, color: "hsl(var(--foreground))", letterSpacing: "0.04em" }}>
                  {lang === "ar" ? "محرك التسليح" : "REBAR ENGINE"}
                </p>
                <p style={{ fontSize: 10, color: "hsl(var(--muted-foreground))" }}>
                  {lang === "ar" ? "نموذج هندسي باراميتري" : "Parametric Reinforcement Model"}
                </p>
              </div>
            </div>
          </div>

          {/* Element Type Selector */}
          <div style={{ padding: "10px 14px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 5, flexShrink: 0 }}>
            {ELEMENT_TYPES.map(el => (
              <button key={el.id} onClick={() => setElementType(el.id)}
                style={{ padding: "7px 4px", borderRadius: 8, fontSize: 10.5, fontWeight: 700, cursor: "pointer", transition: "all 0.15s", textAlign: "center",
                  background: elementType === el.id ? `${el.accent}18` : "rgba(255,255,255,0.03)",
                  border: elementType === el.id ? `1px solid ${el.accent}55` : "1px solid rgba(255,255,255,0.06)",
                  color: elementType === el.id ? el.accent : "hsl(var(--muted-foreground))",
                }}>
                {lang === "ar" ? el.labelAr : el.labelEn}
              </button>
            ))}
          </div>

          {/* Beam Inputs */}
          {elementType === "beam" && (<>
            <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>{lang === "ar" ? "أبعاد الكمرة" : "BEAM GEOMETRY"}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <NumInput label="Span" value={beamParams.span} onChange={v => setB("span", v)} unit="m" min={1} max={20} step={0.5} />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <NumInput label="Width b" value={beamParams.width} onChange={v => setB("width", v)} unit="cm" min={10} max={100} />
                  <NumInput label="Depth h" value={beamParams.depth} onChange={v => setB("depth", v)} unit="cm" min={15} max={200} />
                </div>
                <NumInput label="Cover c" value={beamParams.cover} onChange={v => setB("cover", v)} unit="mm" min={10} max={75} step={5} />
              </div>
            </div>
            <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: "#fca5a5", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>{lang === "ar" ? "حديد سفلي" : "BOTTOM BARS"}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <NumInput label="Count" value={beamParams.bottomBars.count} onChange={v => setBot("count", Math.round(v))} unit="bars" min={1} max={10} />
                <div><label style={{ fontSize: 10, fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>Diameter</label><DiameterPicker value={beamParams.bottomBars.diameter} onChange={d => setBot("diameter", d)} /></div>
              </div>
            </div>
            <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: "#fca5a5", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>{lang === "ar" ? "حديد علوي" : "TOP BARS"}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <NumInput label="Count" value={beamParams.topBars.count} onChange={v => setTop("count", Math.round(v))} unit="bars" min={1} max={6} />
                <div><label style={{ fontSize: 10, fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>Diameter</label><DiameterPicker value={beamParams.topBars.diameter} onChange={d => setTop("diameter", d)} /></div>
              </div>
            </div>
            <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: "#fb923c", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>{lang === "ar" ? "كانات" : "STIRRUPS"}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div><label style={{ fontSize: 10, fontWeight: 600, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>Diameter</label><DiameterPicker value={beamParams.stirrups.diameter} onChange={d => setStir("diameter", d)} /></div>
                <NumInput label="Spacing" value={beamParams.stirrups.spacing} onChange={v => setStir("spacing", v)} unit="mm" min={50} max={500} step={25} />
              </div>
            </div>
            <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: "#60a5fa", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>{lang === "ar" ? "المواد" : "MATERIALS"}</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <NumInput label="fc′" value={beamParams.fc} onChange={v => setB("fc", v)} unit="MPa" min={15} max={80} step={5} />
                <NumInput label="fy" value={beamParams.fy} onChange={v => setB("fy", v)} unit="MPa" min={240} max={600} step={60} />
              </div>
            </div>
            <div style={{ padding: "12px 14px", marginTop: "auto" }}>
              <button onClick={() => setBeamParams(DEFAULT_BEAM_PARAMS)} className="btn btn-ghost btn-sm" style={{ width: "100%", gap: 6, fontSize: 11 }}>
                <RotateCcw style={{ width: 12, height: 12 }} />{lang === "ar" ? "إعادة تعيين" : "Reset Defaults"}
              </button>
            </div>
          </>)}

          {/* Column Inputs */}
          {elementType === "column" && (<>
            <ColInputPanel params={colParams} onChange={setColParams} />
            <div style={{ padding: "12px 14px", marginTop: "auto" }}>
              <button onClick={() => setColParams(DEFAULT_COL_PARAMS)} className="btn btn-ghost btn-sm" style={{ width: "100%", gap: 6, fontSize: 11 }}>
                <RotateCcw style={{ width: 12, height: 12 }} />{lang === "ar" ? "إعادة تعيين" : "Reset Defaults"}
              </button>
            </div>
          </>)}

          {/* Slab Inputs */}
          {elementType === "slab" && (<>
            <SlabInputPanel params={slabParams} onChange={setSlabParams} />
            <div style={{ padding: "12px 14px", marginTop: "auto" }}>
              <button onClick={() => setSlabParams(DEFAULT_SLAB_PARAMS)} className="btn btn-ghost btn-sm" style={{ width: "100%", gap: 6, fontSize: 11 }}>
                <RotateCcw style={{ width: 12, height: 12 }} />{lang === "ar" ? "إعادة تعيين" : "Reset Defaults"}
              </button>
            </div>
          </>)}

          {/* Footing Inputs */}
          {elementType === "footing" && (<>
            <FootingInputPanel params={footParams} onChange={setFootParams} />
            <div style={{ padding: "12px 14px", marginTop: "auto" }}>
              <button onClick={() => setFootParams(DEFAULT_FOOTING_PARAMS)} className="btn btn-ghost btn-sm" style={{ width: "100%", gap: 6, fontSize: 11 }}>
                <RotateCcw style={{ width: 12, height: 12 }} />{lang === "ar" ? "إعادة تعيين" : "Reset Defaults"}
              </button>
            </div>
          </>)}

          {/* Disclaimer */}
          <div style={{ padding: "10px 14px", borderTop: "1px solid rgba(245,158,11,0.12)", background: "rgba(245,158,11,0.04)", flexShrink: 0 }}>
            <p style={{ fontSize: 9.5, color: "rgba(251,191,36,0.75)", lineHeight: 1.55, textAlign: lang === "ar" ? "right" : "left" }}>
              ⚠ {lang === "ar" ? "النتائج للأغراض المرجعية فقط. يجب التحقق من جميع الحسابات من قِبل مهندس مرخص قبل التنفيذ." : "Results are for reference only. Always verify with a licensed structural engineer before construction."}
            </p>
          </div>
        </div>

        {/* ── Right: Output Panel ───────────────────────────── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* Stats bar */}
          <div style={{ padding: "10px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 12, flexShrink: 0, flexWrap: "wrap" }}>
            <div style={{ marginInlineEnd: "auto" }}>
              <p style={{ fontSize: 13, fontWeight: 800, color: "hsl(var(--foreground))", letterSpacing: "-0.01em" }}>
                <span style={{ color: activeEl.accent, marginInlineEnd: 6, fontSize: 11, fontWeight: 600, textTransform: "uppercase" }}>{lang === "ar" ? activeEl.labelAr : activeEl.labelEn}</span>
                {statsLabel}
              </p>
            </div>
            {statsChips.map(({ label, val, color }) => (
              <div key={label} style={{ padding: "4px 10px", borderRadius: 7, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                <span style={{ fontSize: 10, color: "hsl(var(--muted-foreground))" }}>{label}: </span>
                <span style={{ fontSize: 12, fontWeight: 700, color, fontFamily: "monospace" }}>{val}</span>
              </div>
            ))}
            {/* Rule badges */}
            <div style={{ display: "flex", gap: 5 }}>
              {errCount > 0 && <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 6, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", color: "#f87171", fontWeight: 700 }}>{errCount} ✗</span>}
              {warnCount > 0 && <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 6, background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.25)", color: "#fbbf24", fontWeight: 700 }}>{warnCount} ⚠</span>}
              <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 6, background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)", color: "#4ade80", fontWeight: 700 }}>{okCount} ✓</span>
            </div>
            {/* Download DXF only for beam */}
            {elementType === "beam" && (
              <button onClick={downloadDXF} className="btn btn-ghost btn-sm" style={{ gap: 5, fontSize: 11 }}>
                <Download style={{ width: 12, height: 12 }} /> DXF
              </button>
            )}
          </div>

          <Disclaimer />

          {/* ── BEAM TABS ────────── */}
          {elementType === "beam" && (<>
            <div style={{ padding: "0 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", gap: 2, flexShrink: 0 }}>
              {beamTabs.map(tab => {
                const Icon = tab.icon;
                const isActive = beamTab === tab.id;
                return (
                  <button key={tab.id} onClick={() => setBeamTab(tab.id)}
                    style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 12px", fontSize: 11.5, fontWeight: 600, cursor: "pointer", borderRadius: 0, background: "none", border: "none", borderBottom: isActive ? "2px solid hsl(var(--primary))" : "2px solid transparent", color: isActive ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))", transition: "all 0.15s" }}>
                    <Icon style={{ width: 12, height: 12 }} />{lang === "ar" ? tab.ar : tab.en}
                  </button>
                );
              })}
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
              <AnimatePresence mode="wait">
                <motion.div key={beamTab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} style={{ height: "100%" }}>
                  {beamTab === "section" && <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%", minHeight: 400 }}><Section2D params={beamParams} calc={beamCalc} /></div>}
                  {beamTab === "elevation" && <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%", minHeight: 300 }}><Elevation2D params={beamParams} calc={beamCalc} /></div>}
                  {beamTab === "3d" && (
                    <div style={{ height: "100%", minHeight: 480, borderRadius: 12, overflow: "hidden", border: "1px solid rgba(255,255,255,0.07)", position: "relative" }}>
                      <Suspense fallback={<div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", gap: 10, color: "hsl(var(--muted-foreground))" }}><Loader2 style={{ width: 20, height: 20, animation: "spin 1s linear infinite" }} /><span style={{ fontSize: 13 }}>Loading 3D Engine...</span></div>}>
                        <Canvas camera={{ position: [beamCalc.W/500, beamCalc.H/500+0.5, beamParams.span*1.4], fov: 45 }}>
                          <Beam3DScene params={beamParams} calc={beamCalc} />
                        </Canvas>
                      </Suspense>
                      <div style={{ position: "absolute", bottom: 10, left: 10, fontSize: 10, color: "rgba(255,255,255,0.35)", fontFamily: "monospace" }}>Drag to rotate · Scroll to zoom · Right-click to pan</div>
                      <div style={{ position: "absolute", top: 10, right: 10, display: "flex", flexDirection: "column", gap: 4 }}>
                        {[["#dc2626","Bottom bars"],["#dc2626","Top bars"],["#f97316","Stirrups"],["#475569","Concrete"]].map(([c,l])=>(<div key={l} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "rgba(255,255,255,0.6)", background: "rgba(0,0,0,0.5)", padding: "3px 7px", borderRadius: 5 }}><div style={{ width: 8, height: 8, borderRadius: "50%", background: c }}/>{l}</div>))}
                      </div>
                    </div>
                  )}
                  {beamTab === "schedule" && <ScheduleTable params={beamParams} calc={beamCalc} />}
                  {beamTab === "rules" && <RulesPanel rules={beamCalc.rules} label={lang === "ar" ? `تطبيق الكود المصري (ECP 203) وACI 318 على الكمرة ${beamParams.width}×${beamParams.depth}cm` : `Checking ECP 203 & ACI 318 for ${beamParams.width}×${beamParams.depth}cm beam, L=${beamParams.span}m`} />}
                  {beamTab === "lisp" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12, height: "100%" }}>
                      {!lispCode && !lispLoading && (
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", flex: 1, gap: 16, textAlign: "center" }}>
                          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(201,162,39,0.08)", border: "1px solid rgba(201,162,39,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}><Code2 style={{ width: 28, height: 28, color: "hsl(var(--primary) / 0.7)" }}/></div>
                          <div>
                            <p style={{ fontSize: 15, fontWeight: 700, color: "hsl(var(--foreground))", marginBottom: 6 }}>{lang === "ar" ? "توليد كود AutoLISP" : "Generate AutoLISP Code"}</p>
                            <p style={{ fontSize: 12, color: "hsl(var(--muted-foreground))", maxWidth: 380, lineHeight: 1.6 }}>{lang === "ar" ? `توليد كود AutoLISP كامل لرسم الكمرة ${beamParams.width}×${beamParams.depth}` : `Generate complete AutoLISP for beam ${beamParams.width}×${beamParams.depth}cm`}</p>
                          </div>
                          <button onClick={generateLisp} className="btn btn-primary btn-md" style={{ gap: 8 }}><Zap style={{ width: 14, height: 14 }}/>{lang === "ar" ? "توليد الكود" : "Generate AutoLISP"}</button>
                        </div>
                      )}
                      {lispLoading && <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flex: 1, gap: 10, color: "hsl(var(--muted-foreground))" }}><Loader2 style={{ width: 20, height: 20, animation: "spin 1s linear infinite" }}/><span style={{ fontSize: 13 }}>Generating AutoLISP...</span></div>}
                      {lispCode && !lispLoading && (<>
                        <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                          <button onClick={() => { navigator.clipboard.writeText(lispCode); setCopied(true); setTimeout(()=>setCopied(false),2000); }} className="btn btn-ghost btn-sm" style={{ gap: 5 }}>
                            {copied ? <Check style={{ width: 13, height: 13 }}/> : <Copy style={{ width: 13, height: 13 }}/>}{copied ? "Copied!" : "Copy"}
                          </button>
                          <button onClick={downloadLisp} className="btn btn-ghost btn-sm" style={{ gap: 5 }}><Download style={{ width: 13, height: 13 }}/> Download .lsp</button>
                          <button onClick={generateLisp} className="btn btn-ghost btn-sm" style={{ gap: 5 }}><Zap style={{ width: 13, height: 13 }}/> Regenerate</button>
                        </div>
                        <pre style={{ flex: 1, overflowY: "auto", background: "rgba(0,0,0,0.3)", borderRadius: 10, border: "1px solid rgba(255,255,255,0.07)", padding: "14px 16px", fontSize: 11.5, lineHeight: 1.65, color: "#a5b4fc", fontFamily: "'Fira Code',monospace", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{lispCode}</pre>
                      </>)}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </>)}

          {/* ── COLUMN TABS ─────── */}
          {elementType === "column" && (<>
            <div style={{ padding: "0 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", gap: 2, flexShrink: 0 }}>
              {colTabs.map(tab => {
                const Icon = tab.icon;
                const isActive = colTab === tab.id;
                return <button key={tab.id} onClick={() => setColTab(tab.id)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 12px", fontSize: 11.5, fontWeight: 600, cursor: "pointer", borderRadius: 0, background: "none", border: "none", borderBottom: isActive ? "2px solid #6366f1" : "2px solid transparent", color: isActive ? "#a5b4fc" : "hsl(var(--muted-foreground))", transition: "all 0.15s" }}><Icon style={{ width: 12, height: 12 }} />{lang === "ar" ? tab.ar : tab.en}</button>;
              })}
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
              <AnimatePresence mode="wait">
                <motion.div key={colTab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} style={{ height: "100%" }}>
                  {colTab === "section" && <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%", minHeight: 400 }}><ColSection2D params={colParams} calc={colCalc} /></div>}
                  {colTab === "3d" && <Col3DView params={colParams} calc={colCalc} />}
                  {colTab === "schedule" && <ColScheduleTable params={colParams} calc={colCalc} />}
                  {colTab === "rules" && <RulesPanel rules={colCalc.rules} label={lang === "ar" ? `تطبيق الكود على العمود ${colParams.b}×${colParams.h}cm` : `Checking ECP 203 & ACI 318 for ${colParams.b}×${colParams.h}cm column`} />}
                </motion.div>
              </AnimatePresence>
            </div>
          </>)}

          {/* ── SLAB TABS ──────── */}
          {elementType === "slab" && (<>
            <div style={{ padding: "0 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", gap: 2, flexShrink: 0 }}>
              {slabTabs.map(tab => {
                const Icon = tab.icon;
                const isActive = slabTab === tab.id;
                return <button key={tab.id} onClick={() => setSlabTab(tab.id)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 12px", fontSize: 11.5, fontWeight: 600, cursor: "pointer", borderRadius: 0, background: "none", border: "none", borderBottom: isActive ? "2px solid #9333ea" : "2px solid transparent", color: isActive ? "#d8b4fe" : "hsl(var(--muted-foreground))", transition: "all 0.15s" }}><Icon style={{ width: 12, height: 12 }} />{lang === "ar" ? tab.ar : tab.en}</button>;
              })}
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
              <AnimatePresence mode="wait">
                <motion.div key={slabTab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} style={{ height: "100%" }}>
                  {slabTab === "section" && <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%", minHeight: 380 }}><SlabSection2D params={slabParams} calc={slabCalc} /></div>}
                  {slabTab === "elevation" && <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%", minHeight: 280 }}><SlabElevation2D params={slabParams} calc={slabCalc} /></div>}
                  {slabTab === "schedule" && <SlabScheduleTable params={slabParams} calc={slabCalc} />}
                  {slabTab === "rules" && <RulesPanel rules={slabCalc.rules} label={lang === "ar" ? `تطبيق الكود على البلاطة h=${slabParams.thickness}cm - L=${slabParams.span}m` : `Checking ECP 203 & ACI 318 for ${slabParams.thickness}cm slab, L=${slabParams.span}m`} />}
                </motion.div>
              </AnimatePresence>
            </div>
          </>)}

          {/* ── FOOTING TABS ────── */}
          {elementType === "footing" && (<>
            <div style={{ padding: "0 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", gap: 2, flexShrink: 0 }}>
              {footTabs.map(tab => {
                const Icon = tab.icon;
                const isActive = footTab === tab.id;
                return <button key={tab.id} onClick={() => setFootTab(tab.id)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 12px", fontSize: 11.5, fontWeight: 600, cursor: "pointer", borderRadius: 0, background: "none", border: "none", borderBottom: isActive ? "2px solid #d97706" : "2px solid transparent", color: isActive ? "#fcd34d" : "hsl(var(--muted-foreground))", transition: "all 0.15s" }}><Icon style={{ width: 12, height: 12 }} />{lang === "ar" ? tab.ar : tab.en}</button>;
              })}
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
              <AnimatePresence mode="wait">
                <motion.div key={footTab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} style={{ height: "100%" }}>
                  {footTab === "plan" && <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%", minHeight: 420 }}><FootingPlan2D params={footParams} calc={footCalc} /></div>}
                  {footTab === "elevation" && <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%", minHeight: 280 }}><FootingElevation2D params={footParams} calc={footCalc} /></div>}
                  {footTab === "schedule" && <FootingScheduleTable params={footParams} calc={footCalc} />}
                  {footTab === "rules" && <RulesPanel rules={footCalc.rules} label={lang === "ar" ? `تطبيق الكود على الأساس ${footParams.Lx}×${footParams.Ly}cm` : `Checking ECP 203 & ACI 318 for ${footParams.Lx}×${footParams.Ly}cm isolated footing`} />}
                </motion.div>
              </AnimatePresence>
            </div>
          </>)}

        </div>
      </div>
    </AppLayout>
  );
}
