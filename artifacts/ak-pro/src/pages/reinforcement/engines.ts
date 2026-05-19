// ─── Shared Types ─────────────────────────────────────────────────────────────
export interface RuleCheck { rule: string; status: "ok" | "warning" | "error"; message: string; }
const RHO_STEEL = 7850; // kg/m³
const check = (rules: RuleCheck[], rule: string, ok: boolean, pass: string, fail: string, s: "warning" | "error" = "error") =>
  rules.push({ rule, status: ok ? "ok" : s, message: ok ? pass : fail });

// ─── Column ───────────────────────────────────────────────────────────────────
export interface ColParams {
  b: number; h: number; height: number; cover: number;
  longBars: { diameter: number; count: number };
  ties: { diameter: number; spacing: number };
  fc: number; fy: number;
}
export interface ColCalc {
  B: number; H: number;
  Ag: number; As: number; rho: number;
  barPos: { x: number; y: number }[];
  tieZ: number[];
  Pn_kN: number;
  weight_long: number; weight_ties: number; weight_total: number;
  rules: RuleCheck[];
}

export function computeColumn(p: ColParams): ColCalc {
  const B = p.b * 10, H = p.h * 10;
  const cv = p.cover, dt = p.ties.diameter, db = p.longBars.diameter;
  const n = Math.max(4, p.longBars.count);
  const heightMm = p.height * 1000;

  const xMin = cv + dt + db / 2, xMax = B - cv - dt - db / 2;
  const yMin = cv + dt + db / 2, yMax = H - cv - dt - db / 2;
  const w = Math.max(1, xMax - xMin), hh = Math.max(1, yMax - yMin);
  const perim = 2 * (w + hh);

  const barPos = Array.from({ length: n }, (_, i) => {
    let d = (i / n) * perim;
    if (d <= w) return { x: xMin + d, y: yMin };
    d -= w;
    if (d <= hh) return { x: xMax, y: yMin + d };
    d -= hh;
    if (d <= w) return { x: xMax - d, y: yMax };
    d -= w;
    return { x: xMin, y: yMax - d };
  });

  const tieZ: number[] = [];
  for (let z = cv + dt; z <= heightMm - cv - dt; z += p.ties.spacing) tieZ.push(z);

  const Ag = B * H;
  const As = n * Math.PI * (db / 2) ** 2;
  const rho = As / Ag;
  const Pn_kN = (0.85 * p.fc * (Ag - As) + p.fy * As) / 1000;

  const weight_long = n * Math.PI * (db / 2) ** 2 / 1e6 * (heightMm + 2 * 12 * db) / 1e3 * RHO_STEEL;
  const tiePerim = 2 * (B - 2 * cv + H - 2 * cv) + 8 * dt;
  const weight_ties = tieZ.length * Math.PI * (dt / 2) ** 2 / 1e6 * tiePerim / 1e3 * RHO_STEEL;
  const weight_total = weight_long + weight_ties;

  const rules: RuleCheck[] = [];
  check(rules, "ECP 203 §6-9.1", rho >= 0.01, `ρ=${(rho * 100).toFixed(2)}% ≥ ρ_min=1.0% ✓`, `ρ=${(rho * 100).toFixed(2)}% < 1% — increase steel area`);
  check(rules, "ECP 203 §6-9.1", rho <= 0.08, `ρ=${(rho * 100).toFixed(2)}% ≤ ρ_max=8.0% ✓`, `ρ=${(rho * 100).toFixed(2)}% > 8% — over-reinforced`);
  check(rules, "ACI 318 §10.7.3", n >= 4, `${n} bars ≥ 4 min (rectangular) ✓`, `${n} bars < 4 minimum required`);
  const maxTieSp = Math.min(16 * db, 48 * dt, Math.min(B, H));
  check(rules, "ACI 318 §25.7.2", p.ties.spacing <= maxTieSp, `s=${p.ties.spacing}mm ≤ min(16db,48dt,b)=${maxTieSp.toFixed(0)}mm ✓`, `s=${p.ties.spacing}mm > max ${maxTieSp.toFixed(0)}mm`, "warning");
  check(rules, "ECP 203 §6-9.2", Math.min(B, H) >= 200, `min dim=${Math.min(B, H)}mm ≥ 200mm ✓`, `min dim < 200mm recommended`, "warning");

  return { B, H, Ag, As, rho, barPos, tieZ, Pn_kN, weight_long, weight_ties, weight_total, rules };
}

export const DEFAULT_COL_PARAMS: ColParams = {
  b: 40, h: 40, height: 3, cover: 40,
  longBars: { diameter: 16, count: 8 },
  ties: { diameter: 8, spacing: 200 },
  fc: 25, fy: 360,
};

// ─── Slab ─────────────────────────────────────────────────────────────────────
export interface SlabParams {
  span: number; thickness: number; cover: number;
  botBars: { diameter: number; spacing: number };
  topBars: { diameter: number; spacing: number };
  fc: number; fy: number;
}
export interface SlabCalc {
  H: number; d_eff: number;
  As_bot: number; As_top: number;
  rho_bot: number; rho_top: number;
  n_bot_pm: number; n_top_pm: number;
  weight_bot_m2: number; weight_top_m2: number; weight_total_m2: number;
  rules: RuleCheck[];
}

export function computeSlab(p: SlabParams): SlabCalc {
  const H = p.thickness * 10;
  const cv = p.cover;
  const db = p.botBars.diameter, spb = p.botBars.spacing;
  const dt = p.topBars.diameter, spt = p.topBars.spacing;
  const L = p.span * 1000;

  const d_eff = H - cv - db / 2;
  const n_bot_pm = 1000 / spb;
  const n_top_pm = 1000 / spt;
  const As_bot = n_bot_pm * Math.PI * (db / 2) ** 2;
  const As_top = n_top_pm * Math.PI * (dt / 2) ** 2;
  const rho_bot = As_bot / (1000 * d_eff);
  const rho_top = As_top / (1000 * (H - cv - dt / 2));

  const weight_bot_m2 = n_bot_pm * Math.PI * (db / 2) ** 2 / 1e6 * (L + 2 * 12 * db) / 1e3 * RHO_STEEL;
  const weight_top_m2 = n_top_pm * Math.PI * (dt / 2) ** 2 / 1e6 * L / 1e3 * RHO_STEEL;
  const weight_total_m2 = weight_bot_m2 + weight_top_m2;

  const rules: RuleCheck[] = [];
  check(rules, "ECP 203 §6-4", H >= L / 20, `h=${H}mm ≥ L/20=${(L / 20).toFixed(0)}mm ✓`, `h=${H}mm < L/20=${(L / 20).toFixed(0)}mm — increase thickness`);
  check(rules, "ECP 203 §6-4.2", H >= 100, `h=${H}mm ≥ 100mm min ✓`, `h=${H}mm < 100mm — too thin`);
  check(rules, "ACI 318 §7.6.1", rho_bot >= 0.0018, `ρ_bot=${(rho_bot * 100).toFixed(3)}% ≥ 0.18% ✓`, `ρ_bot below min shrinkage reinforcement`);
  const maxSp = Math.min(3 * H, 450);
  check(rules, "ACI 318 §7.7.2", spb <= maxSp, `s_bot=${spb}mm ≤ min(3h,450)=${maxSp.toFixed(0)}mm ✓`, `s_bot=${spb}mm > max spacing`, "warning");
  check(rules, "ACI 318 §7.7.2", spt <= maxSp, `s_top=${spt}mm ≤ min(3h,450)=${maxSp.toFixed(0)}mm ✓`, `s_top=${spt}mm > max spacing`, "warning");

  return { H, d_eff, As_bot, As_top, rho_bot, rho_top, n_bot_pm, n_top_pm, weight_bot_m2, weight_top_m2, weight_total_m2, rules };
}

export const DEFAULT_SLAB_PARAMS: SlabParams = {
  span: 4, thickness: 20, cover: 20,
  botBars: { diameter: 12, spacing: 150 },
  topBars: { diameter: 10, spacing: 200 },
  fc: 25, fy: 360,
};

// ─── Footing ──────────────────────────────────────────────────────────────────
export interface FootingParams {
  col_b: number; col_h: number;
  Lx: number; Ly: number;
  depth: number; cover: number;
  barsX: { diameter: number; spacing: number };
  barsY: { diameter: number; spacing: number };
  fc: number; fy: number;
}
export interface FootingCalc {
  Lx_mm: number; Ly_mm: number; D_mm: number;
  n_x: number; n_y: number;
  As_x: number; As_y: number;
  rho_x: number; rho_y: number;
  d_eff_x: number; d_eff_y: number;
  barX_pos: number[]; barY_pos: number[];
  weight_x: number; weight_y: number; weight_total: number;
  rules: RuleCheck[];
}

export function computeFooting(p: FootingParams): FootingCalc {
  const Lx_mm = p.Lx * 10, Ly_mm = p.Ly * 10;
  const D_mm = p.depth * 10;
  const cv = p.cover;
  const dx = p.barsX.diameter, spx = p.barsX.spacing;
  const dy = p.barsY.diameter, spy = p.barsY.spacing;

  const n_x = Math.max(2, Math.round((Lx_mm - 2 * cv) / spx) + 1);
  const n_y = Math.max(2, Math.round((Ly_mm - 2 * cv) / spy) + 1);
  const act_spx = n_x > 1 ? (Lx_mm - 2 * cv) / (n_x - 1) : 0;
  const act_spy = n_y > 1 ? (Ly_mm - 2 * cv) / (n_y - 1) : 0;

  const barX_pos = Array.from({ length: n_x }, (_, i) => cv + i * act_spx);
  const barY_pos = Array.from({ length: n_y }, (_, i) => cv + i * act_spy);

  const d_eff_x = D_mm - cv - dy - dx / 2;
  const d_eff_y = D_mm - cv - dy / 2;
  const As_x = n_x * Math.PI * (dx / 2) ** 2;
  const As_y = n_y * Math.PI * (dy / 2) ** 2;
  const rho_x = As_x / (Ly_mm * d_eff_x);
  const rho_y = As_y / (Lx_mm * d_eff_y);

  const weight_x = n_x * Math.PI * (dx / 2) ** 2 / 1e6 * Ly_mm / 1e3 * RHO_STEEL;
  const weight_y = n_y * Math.PI * (dy / 2) ** 2 / 1e6 * Lx_mm / 1e3 * RHO_STEEL;
  const weight_total = weight_x + weight_y;

  const rules: RuleCheck[] = [];
  check(rules, "ECP 203 §10-3", D_mm >= 300, `D=${D_mm}mm ≥ 300mm min ✓`, `D=${D_mm}mm < 300mm min for isolated footing`);
  check(rules, "ACI 318 §13.3.1", rho_x >= 0.0018, `ρ_x=${(rho_x * 100).toFixed(3)}% ≥ 0.18% ✓`, `ρ_x below min ratio`);
  check(rules, "ACI 318 §13.3.1", rho_y >= 0.0018, `ρ_y=${(rho_y * 100).toFixed(3)}% ≥ 0.18% ✓`, `ρ_y below min ratio`);
  const maxSp = Math.min(450, 3 * D_mm);
  check(rules, "ACI 318 §13.3.2", spx <= maxSp, `s_x=${spx}mm ≤ ${maxSp}mm ✓`, `s_x too large`, "warning");
  check(rules, "ACI 318 §13.3.2", spy <= maxSp, `s_y=${spy}mm ≤ ${maxSp}mm ✓`, `s_y too large`, "warning");
  const col_b_mm = p.col_b * 10, col_h_mm = p.col_h * 10;
  const oh_x = (Lx_mm - col_b_mm) / 2, oh_y = (Ly_mm - col_h_mm) / 2;
  check(rules, "ECP 203 §10-2", oh_x >= 150 && oh_y >= 150, `Overhangs ${oh_x.toFixed(0)}/${oh_y.toFixed(0)}mm ≥ 150mm ✓`, `Footing overhang < 150mm — increase footing size`, "warning");

  return { Lx_mm, Ly_mm, D_mm, n_x, n_y, As_x, As_y, rho_x, rho_y, d_eff_x, d_eff_y, barX_pos, barY_pos, weight_x, weight_y, weight_total, rules };
}

export const DEFAULT_FOOTING_PARAMS: FootingParams = {
  col_b: 40, col_h: 40,
  Lx: 180, Ly: 180,
  depth: 60, cover: 75,
  barsX: { diameter: 16, spacing: 150 },
  barsY: { diameter: 16, spacing: 150 },
  fc: 25, fy: 360,
};
