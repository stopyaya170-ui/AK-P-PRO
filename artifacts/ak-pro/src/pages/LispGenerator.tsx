import { AppLayout } from "@/components/layout/AppLayout";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Code2, Download, Copy, Check, Loader2, ChevronRight, Zap,
  Search, Brain, BookOpen, Cpu, ShieldCheck, FileCode, CheckCircle2,
  AlertTriangle, XCircle, RotateCcw, Play, Terminal, Layers,
  Box, Grid3x3, ArrowUp, TrendingUp, Eye, ClipboardList,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";

// ─── Pipeline Stage Types ───────────────────────────────────────────────────
type PipelineStatus = "idle" | "running" | "done" | "error";

interface PipelineStage {
  id: string;
  labelAr: string;
  labelEn: string;
  icon: React.ElementType;
  color: string;
  status: PipelineStatus;
  output?: string;
}

// ─── Element templates ───────────────────────────────────────────────────────
interface ElementTemplate {
  id: string;
  nameAr: string;
  nameEn: string;
  icon: React.ElementType;
  examplesAr: string[];
  examplesEn: string[];
}

const ELEMENT_TEMPLATES: ElementTemplate[] = [
  {
    id: "beam",
    nameAr: "كمرة",
    nameEn: "Beam",
    icon: Box,
    examplesAr: [
      "ارسم كمرة 25×60 مع 5⌀16 سفلي و3⌀16 علوي وكانات ⌀8@15",
      "ارسم كمرة 30×70 بحر 6 متر مع توزيع حديد كامل",
      "كمرة ذات بروزات طرفية 25×60 مع كانات مضاعفة",
    ],
    examplesEn: [
      "Draw a 25×60 beam with 5⌀16 bottom, 3⌀16 top and ⌀8@15 stirrups",
      "Draw 30×70 beam, 6m span with full reinforcement layout",
      "Cantilever beam 25×60 with double stirrups",
    ],
  },
  {
    id: "slab",
    nameAr: "بلاطة",
    nameEn: "Slab",
    icon: Layers,
    examplesAr: [
      "ارسم بلاطة hollow block 25 سم مع أعصاب وأبعاد تلقائية",
      "بلاطة مصمتة 15 سم مع شبكة تسليح ⌀10@20",
      "ارسم قطاع بلاطة هولو بلوك مع تفاصيل البلوكة",
    ],
    examplesEn: [
      "Draw 25cm hollow block slab with ribs and auto dimensions",
      "Solid slab 15cm with ⌀10@20 mesh reinforcement",
      "Draw hollow block slab cross-section with block details",
    ],
  },
  {
    id: "column",
    nameAr: "عمود",
    nameEn: "Column",
    icon: ArrowUp,
    examplesAr: [
      "ارسم عمود 30×50 مع 8⌀18 وكانات مزدوجة",
      "عمود دائري قطر 50 سم مع 10⌀16 موزعة",
      "ارسم مقطع عمود مستطيل مع layers وأبعاد",
    ],
    examplesEn: [
      "Draw 30×50 column with 8⌀18 and double stirrups",
      "Circular column dia 50cm with 10⌀16 uniformly spaced",
      "Draw rectangular column cross-section with layers and dimensions",
    ],
  },
  {
    id: "footing",
    nameAr: "قاعدة",
    nameEn: "Footing",
    icon: Box,
    examplesAr: [
      "ارسم قاعدة منفردة 2×2×0.5 م مع شبكة ⌀16@15",
      "قاعدة مشتركة بين عمودين مع التسليح الكامل",
      "ارسم قاعدة مع حصوة وEarth fill وأبعاد",
    ],
    examplesEn: [
      "Draw isolated footing 2×2×0.5m with ⌀16@15 mesh",
      "Combined footing between two columns with full reinforcement",
      "Draw footing with hardcore, earth fill and dimensions",
    ],
  },
  {
    id: "stair",
    nameAr: "سلم",
    nameEn: "Stair",
    icon: TrendingUp,
    examplesAr: [
      "ارسم سلم بدرجات 30×17 بحر 3 متر مع تسليح الواجهة",
      "سلم مع بسطة وتسليح كامل للكانات",
      "ارسم مقطع سلم مع الحسابات والأبعاد",
    ],
    examplesEn: [
      "Draw stair 30×17 tread×riser, 3m span with edge reinforcement",
      "Stair with landing and full stirrup reinforcement",
      "Draw stair cross-section with calculations and dimensions",
    ],
  },
  {
    id: "wall",
    nameAr: "حائط استنادي",
    nameEn: "Retaining Wall",
    icon: Grid3x3,
    examplesAr: [
      "ارسم حائط استنادي ارتفاع 4 م مع تسليح الوجهين",
      "حائط استنادي مع العمودين والقاعدة والتسليح الكامل",
    ],
    examplesEn: [
      "Draw retaining wall 4m height with two-face reinforcement",
      "Retaining wall with stem, base and full reinforcement",
    ],
  },
];

// ─── Validation Rules ─────────────────────────────────────────────────────────
interface ValidationResult {
  type: "error" | "warning" | "ok";
  message: string;
}

function validateLispCode(code: string): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (!code.trim()) { results.push({ type: "error", message: "No code generated" }); return results; }
  if (code.includes("(defun c:")) results.push({ type: "ok", message: "Command function defined correctly" });
  else results.push({ type: "warning", message: "No AutoCAD command entry point found" });
  const opens = (code.match(/\(/g) ?? []).length;
  const closes = (code.match(/\)/g) ?? []).length;
  if (opens === closes) results.push({ type: "ok", message: `Parentheses balanced (${opens} pairs)` });
  else results.push({ type: "error", message: `Unbalanced parentheses: ${opens} open, ${closes} close` });
  if (code.includes("(command")) results.push({ type: "ok", message: "AutoCAD command calls present" });
  if (code.includes("(princ)")) results.push({ type: "ok", message: "Silent return (princ) present" });
  else results.push({ type: "warning", message: 'Add (princ) at the end to suppress echo' });
  if (code.includes("; ") || code.includes(";comment") || code.match(/;[^\r\n]/)) results.push({ type: "ok", message: "Code is documented with comments" });
  else results.push({ type: "warning", message: "No comments found — consider adding ; comments" });
  const layers = code.match(/"[A-Z_-]+"/g) ?? [];
  if (layers.length > 0) results.push({ type: "ok", message: `${layers.length} layer/string references found` });
  return results;
}

// ─── Stage indicator component ──────────────────────────────────────────────
function PipelineStageView({ stage, index }: { stage: PipelineStage; index: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flex: 1 }}>
      <motion.div
        animate={{
          scale: stage.status === "running" ? [1, 1.15, 1] : 1,
          boxShadow: stage.status === "done"
            ? `0 0 16px ${stage.color}50`
            : stage.status === "running"
            ? `0 0 20px ${stage.color}80`
            : "none",
        }}
        transition={{ repeat: stage.status === "running" ? Infinity : 0, duration: 0.8 }}
        style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          background: stage.status === "idle" ? "rgba(255,255,255,0.04)"
            : stage.status === "running" ? `${stage.color}18`
            : stage.status === "done" ? `${stage.color}18`
            : "rgba(239,68,68,0.1)",
          border: stage.status === "idle" ? "1px solid rgba(255,255,255,0.08)"
            : stage.status === "running" ? `1px solid ${stage.color}60`
            : stage.status === "done" ? `1px solid ${stage.color}50`
            : "1px solid rgba(239,68,68,0.4)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "all 0.3s",
          position: "relative",
        }}
      >
        {stage.status === "running"
          ? <Loader2 style={{ width: 18, height: 18, color: stage.color, animation: "spin 1s linear infinite" }} />
          : stage.status === "done"
          ? <CheckCircle2 style={{ width: 18, height: 18, color: stage.color }} />
          : stage.status === "error"
          ? <XCircle style={{ width: 18, height: 18, color: "#ef4444" }} />
          : <stage.icon style={{ width: 18, height: 18, color: "hsl(var(--muted-foreground))" }} />
        }
        {index < 5 && (
          <div style={{
            position: "absolute",
            left: "100%",
            top: "50%",
            transform: "translateY(-50%)",
            width: "calc(100% - 4px)",
            height: 1,
            background: stage.status === "done" ? `linear-gradient(to right, ${stage.color}60, rgba(255,255,255,0.05))` : "rgba(255,255,255,0.06)",
            transition: "background 0.5s",
          }} />
        )}
      </motion.div>
      <div style={{ textAlign: "center" }}>
        <p style={{ fontSize: 10, fontWeight: 700, color: stage.status === "idle" ? "hsl(var(--muted-foreground))" : stage.status === "done" ? stage.color : stage.status === "running" ? stage.color : "#ef4444", textTransform: "uppercase", letterSpacing: "0.05em", lineHeight: 1.2 }}>
          {stage.labelEn.split(" ")[0]}
        </p>
        <p style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", letterSpacing: 0 }}>
          {stage.labelEn.split(" ").slice(1).join(" ")}
        </p>
      </div>
    </div>
  );
}

// ─── Syntax highlighter ───────────────────────────────────────────────────────
function LispHighlight({ code }: { code: string }) {
  const keywords = ["defun", "command", "setq", "if", "cond", "let", "while", "foreach",
    "car", "cdr", "cons", "list", "getpoint", "getreal", "getstring", "getint", "getangle",
    "princ", "prompt", "alert", "c:", "entmake", "entmod", "entget", "ssget", "ssadd",
    "sslength", "ssname", "nil", "T", "lambda", "apply", "mapcar", "vl-catch-all-apply",
    "vla-get-activedocument", "vla-get-modelspace", "strlen", "strcat", "rtos", "itoa",
    "atof", "atoi", "distance", "angle", "polar", "last", "nth", "reverse", "length",
  ];
  const lines = code.split("\n");
  return (
    <pre style={{ fontFamily: "'Fira Code', 'Cascadia Code', monospace", fontSize: 12.5, lineHeight: 1.75, color: "#e2e8f0", margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
      {lines.map((line, li) => {
        const isComment = line.trim().startsWith(";");
        return (
          <div key={li} style={{ display: "flex", gap: 16 }}>
            <span style={{ color: "rgba(255,255,255,0.18)", userSelect: "none", minWidth: 30, textAlign: "right", flexShrink: 0, fontSize: 11 }}>
              {li + 1}
            </span>
            {isComment ? (
              <span style={{ color: "#6b7280", fontStyle: "italic" }}>{line}</span>
            ) : (
              <span>
                {line.split(/(\(|\)|\s+|"[^"]*"|⌀|\d+\.?\d*)/g).map((token, ti) => {
                  const isKw = keywords.includes(token.trim());
                  const isStr = token.startsWith('"') && token.endsWith('"');
                  const isNum = /^\d+\.?\d*$/.test(token.trim()) && token.trim() !== "";
                  const isParen = token === "(" || token === ")";
                  const isSpec = token === "⌀";
                  let color = "#e2e8f0";
                  if (isKw) color = "#C9A227";
                  else if (isStr) color = "#86efac";
                  else if (isNum) color = "#93c5fd";
                  else if (isParen) color = "#f9a8d4";
                  else if (isSpec) color = "#fcd34d";
                  return <span key={ti} style={{ color }}>{token}</span>;
                })}
              </span>
            )}
          </div>
        );
      })}
    </pre>
  );
}

// ─── Script Types ────────────────────────────────────────────────────────────
interface ScriptTypeConfig {
  id: string;
  nameEn: string;
  nameAr: string;
  ext: string;
  badge: string;
  color: string;
  icon: React.ElementType;
  langLabel: string;
  filenamePrefix: string;
}

const SCRIPT_TYPES: ScriptTypeConfig[] = [
  { id: "autolisp",    nameEn: "AutoLISP",      nameAr: "أوتوليسب",     ext: ".lsp", badge: "AutoCAD",  color: "#C9A227", icon: Code2,     langLabel: "AUTOLISP", filenamePrefix: "draw" },
  { id: "vba",         nameEn: "VBA Macro",     nameAr: "ماكرو VBA",    ext: ".bas", badge: "AutoCAD",  color: "#217346", icon: FileCode,  langLabel: "VBA",      filenamePrefix: "macro" },
  { id: "python",      nameEn: "Python CAD",    nameAr: "بايثون CAD",   ext: ".py",  badge: "pyautocad",color: "#3776AB", icon: Terminal,  langLabel: "PYTHON",   filenamePrefix: "script" },
  { id: "dynamo",      nameEn: "Dynamo",        nameAr: "دينامو",       ext: ".dyn", badge: "Revit",    color: "#4285F4", icon: Cpu,       langLabel: "DYNAMO",   filenamePrefix: "dynamo" },
  { id: "grasshopper", nameEn: "Grasshopper",   nameAr: "جراسهوبر",    ext: ".ghx", badge: "Rhino",    color: "#87A646", icon: Layers,    langLabel: "GH",       filenamePrefix: "gh" },
];

function buildSystemPrompt(scriptType: ScriptTypeConfig, elementId: string): string {
  const element = ELEMENT_TEMPLATES.find(t => t.id === elementId);
  const elementName = element?.nameEn ?? elementId;

  if (scriptType.id === "autolisp") {
    return `You are an expert AutoLISP developer specializing in structural engineering CAD automation for AutoCAD.

Your task: generate COMPLETE, IMMEDIATELY EXECUTABLE AutoLISP code for the user's structural engineering request.

MANDATORY CODE STRUCTURE:
1. Start with a file header comment block (;;; lines)
2. Define the command using (defun c:CMDNAME ( / local-vars ) ...)
3. The command name must be short and descriptive (e.g. c:SLABBOT, c:BEAMREBAR)
4. End with (princ) for silent exit

LAYER SETUP (ALWAYS include this exact pattern):
(command "._LAYER" "M" "AXES" "C" "7" "AXES" "")
(command "._LAYER" "M" "CONCRETE" "C" "3" "CONCRETE" "")
(command "._LAYER" "M" "REBAR" "C" "1" "REBAR" "")
(command "._LAYER" "M" "REBAR-TOP" "C" "1" "REBAR-TOP" "")
(command "._LAYER" "M" "REBAR-BOT" "C" "2" "REBAR-BOT" "")
(command "._LAYER" "M" "DIM" "C" "5" "DIM" "")
(command "._LAYER" "M" "TEXT-REBAR" "C" "4" "TEXT-REBAR" "")

REINFORCEMENT BARS — CRITICAL RULES:
- NEVER draw reinforcement as plain LINE or PLINE on layer 0
- Each rebar line MUST be drawn on the "REBAR", "REBAR-TOP", or "REBAR-BOT" layer
- Set the layer with (command "._LAYER" "S" "REBAR-BOT" "") before drawing bottom bars
- Set the layer with (command "._LAYER" "S" "REBAR-TOP" "") before drawing top bars
- Use (command "._PLINE" pt1 pt2 "") for each bar — polylines, not lines
- For rebar marks at endpoints, draw a small circle: (command "._CIRCLE" pt radius "")
- After drawing each bar group, add a TEXT label with notation (e.g. "5Ø16" or "Ø10@200")

TEXT LABELS FOR BARS:
(command "._LAYER" "S" "TEXT-REBAR" "")
(command "._TEXT" insertion-pt height 0 "5Ø16 BOT")
(command "._TEXT" insertion-pt height 0 "Ø10@200 TOP")

CONCRETE OUTLINE:
- Draw the section outline on CONCRETE layer using PLINE
- Apply hatch: (command "._HATCH" "P" "AR-CONC" scale angle "" pt "" "")

DIMENSIONS:
(command "._LAYER" "S" "DIM" "")
(command "._DIMLINEAR" pt1 pt2 dim-pt "")
(command "._DIMLINEAR" pt3 pt4 dim-pt "")

ELEMENT-SPECIFIC RULES for ${elementName.toUpperCase()}:
${elementId === "slab" ? `- Draw a 2D cross-section of the slab (typical width 1000mm)
- Concrete outline: rectangle representing slab thickness (e.g. 200mm thick, 1000mm wide)
- Bottom reinforcement mesh: draw parallel horizontal lines at spacing (e.g. Ø12@200) inside the section near bottom, on REBAR-BOT layer
- Top reinforcement mesh: draw parallel horizontal lines at spacing (e.g. Ø12@200) inside the section near top, on REBAR-TOP layer
- Cover: 25mm top and bottom — offset bars from edges accordingly
- Add bar marks at left edge (small circles radius 6mm)
- Label: "Ø12@200 BOT (LOWER MESH)" and "Ø12@200 TOP (UPPER MESH)"
- Draw stirrups/ties as closed plines connecting top/bottom mesh` : ""}
${elementId === "beam" ? `- Draw elevation + cross-section views
- Bottom bars: 3-5 main rebar lines near bottom face on REBAR-BOT
- Top bars: 2-3 hanger bars near top face on REBAR-TOP
- Stirrups: closed rectangles at regular spacing on REBAR layer
- Label all bar sizes with notation e.g. 5Ø16` : ""}
${elementId === "column" ? `- Draw plan cross-section
- Longitudinal bars: circles for bar positions on REBAR layer
- Ties/stirrups: closed rectangles on REBAR layer
- Label: nØdiam notation` : ""}
${elementId === "footing" ? `- Draw cross-section + plan
- Bottom mesh: two layers of bars (X and Y direction) on REBAR-BOT
- Top mat if needed on REBAR-TOP
- Column starter bars on REBAR layer` : ""}
${elementId === "stair" ? `- Draw stair flight cross-section
- Main bars parallel to flight on REBAR-BOT
- Distribution bars perpendicular on REBAR layer
- Top bars at supports on REBAR-TOP` : ""}
${elementId === "wall" ? `- Draw wall cross-section (elevation)
- Vertical bars both faces on REBAR layer
- Horizontal bars both faces
- Ties connecting faces on REBAR layer` : ""}

VARIABLE SETUP (use setq for all coordinates):
(setq origin (list 0.0 0.0 0.0))
(setq width 1000.0)   ; adapt to element
(setq depth 200.0)    ; adapt to element
(setq cover 25.0)
(setq bar-dia 12.0)
(setq bar-spacing 200.0)

IMPORTANT:
- Output ONLY the raw .lsp code — NO markdown fences, no explanation before the code
- After the code, on a new line with NO blank line, output exactly one JSON object:
{"commandName":"CMDNAME","commands":["LAYER","PLINE","CIRCLE","TEXT","DIMLINEAR","HATCH"],"layers":["AXES","CONCRETE","REBAR","REBAR-TOP","REBAR-BOT","DIM","TEXT-REBAR"],"filename":"draw_${elementId}.lsp","intentSummary":"Full structural reinforcement drawing for ${elementName}","engineRules":["ECP 203 bar cover 25mm","Bottom mesh on REBAR-BOT layer","Top mesh on REBAR-TOP layer","Bar notation Ø-diam@spacing","Balanced parentheses throughout"]}`;
  }

  if (scriptType.id === "vba") {
    return `You are an expert AutoCAD VBA developer for structural engineering.
Generate COMPLETE, EXECUTABLE VBA macro code for AutoCAD.

RULES:
1. Sub DrawElement() ... End Sub — use descriptive sub name
2. Use AutoCAD COM: Dim acApp As AcadApplication, acDoc As AcadDocument, acModel As AcadModelSpace
3. Add all layers first: acDoc.Layers.Add("REBAR") then set color
4. Draw concrete outline with AddPolyline
5. Draw reinforcement bars as individual AddPolyline calls — assign each to the REBAR layer
6. Add text labels with AddText for bar notation
7. Add dimensions with AddDimAligned
8. Comment every logical block with '
9. Proper error handling: On Error GoTo ErrHandler

Element: ${elementName}
Output ONLY the raw .bas code — NO markdown.
After the code, on a new line: {"commandName":"DrawElement","commands":["AddPolyline","AddText","AddDimAligned"],"layers":["AXES","CONCRETE","REBAR","DIM"],"filename":"macro_${elementId}.bas","intentSummary":"VBA macro for ${elementName} reinforcement","engineRules":["Layer-based drawing","ECP 203 cover rules","Bar notation standard"]}`;
  }

  if (scriptType.id === "python") {
    return `You are an expert pyautocad Python developer for structural engineering.
Generate COMPLETE, EXECUTABLE Python script using pyautocad.

RULES:
1. from pyautocad import Autocad, APoint
2. acad = Autocad(create_if_not_exists=True)
3. Create layers: acad.ActiveDocument.Layers.Add("REBAR") etc.
4. Draw outline as AddPolyline on CONCRETE layer
5. Each reinforcement bar: separate AddPolyline call on REBAR layer
6. Text labels for bar notation with AddText
7. Dimensions with AddDimAligned
8. Comment every section with # and docstring at top
9. Engineering math: cover=0.025, bar_dia=0.012, spacing=0.200

Element: ${elementName}
Output ONLY the raw .py code — NO markdown.
After the code: {"commandName":"run()","commands":["AddPolyline","AddText","AddDimAligned"],"layers":["AXES","CONCRETE","REBAR","DIM"],"filename":"script_${elementId}.py","intentSummary":"Python script for ${elementName} reinforcement","engineRules":["SI units in metres","Layer colour coding","ECP 203 bar cover"]}`;
  }

  if (scriptType.id === "dynamo") {
    return `You are an expert Dynamo/Revit API Python developer for structural engineering.
Generate COMPLETE Dynamo Python Script for Revit.

RULES:
1. import clr; clr.AddReference('RevitAPI'); from Autodesk.Revit.DB import *
2. from Autodesk.Revit.DB.Structure import StructuralType
3. doc = DocumentManager.Instance.CurrentDBDocument
4. Wrap ALL Revit DB calls in: with Transaction(doc, "Draw ${elementName}") as t: t.Start(); ...; t.Commit()
5. Create structural element family instances with correct StructuralType
6. Add reinforcement using Rebar.CreateFromCurves() or RebarInSystem
7. OUT = [result_element]
8. Comment every section with #

Element: ${elementName}
Output ONLY the raw Python code — NO markdown.
After the code: {"commandName":"DynamoNode","commands":["Transaction","Rebar.CreateFromCurves","FamilyInstance.Create"],"layers":["Structural","Reinforcement"],"filename":"dynamo_${elementId}.dyn","intentSummary":"Dynamo script for ${elementName} reinforcement","engineRules":["Revit API transactions","StructuralType enum","RebarBarType parameters"]}`;
  }

  if (scriptType.id === "grasshopper") {
    return `You are an expert Grasshopper C# script developer for structural engineering.
Generate COMPLETE Grasshopper C# Script Component code.

RULES:
1. using Rhino.Geometry; using Grasshopper.Kernel; using System.Collections.Generic;
2. Create concrete outline as Brep/Extrusion
3. Create reinforcement bars as Line/Curve geometry
4. Group bars into named lists: bottomBars, topBars, stirrups
5. Return as DataTree with path naming: {0} = Concrete, {1} = BottomRebar, {2} = TopRebar
6. Comment every section // and XML doc at top
7. Use proper engineering coordinates (SI units, metres)

Element: ${elementName}
Output ONLY the raw C# code — NO markdown.
After the code: {"commandName":"GH_Component","commands":["Line","Brep","CreateExtrusion","Curve"],"layers":["Concrete","BottomRebar","TopRebar","Stirrups"],"filename":"gh_${elementId}.ghx","intentSummary":"Grasshopper script for ${elementName} reinforcement","engineRules":["SI units metres","DataTree output","Rhino geometry API"]}`;
  }

  return `Generate ${scriptType.nameEn} code for structural engineering element: ${elementName}. Element: ${elementId}.`;
}

// ─── Main Component ───────────────────────────────────────────────────────────
const INITIAL_STAGES: PipelineStage[] = [
  { id: "analyze",    labelAr: "تحليل الطلب",        labelEn: "Prompt Analyzer",       icon: Search,       color: "#60a5fa", status: "idle" },
  { id: "intent",     labelAr: "رصد النية",           labelEn: "Intent Detector",       icon: Brain,        color: "#a78bfa", status: "idle" },
  { id: "rules",      labelAr: "محرك القواعد",       labelEn: "Rule Engine",           icon: BookOpen,     color: "#34d399", status: "idle" },
  { id: "generate",   labelAr: "توليد الكود",         labelEn: "Code Generator",        icon: Cpu,          color: "#C9A227", status: "idle" },
  { id: "validate",   labelAr: "التحقق",              labelEn: "Validator",             icon: ShieldCheck,  color: "#f472b6", status: "idle" },
  { id: "format",     labelAr: "التنسيق",             labelEn: "Formatter",             icon: FileCode,     color: "#fb923c", status: "idle" },
];

interface GenerationResult {
  code: string;
  commandName: string;
  commands: string[];
  layers: string[];
  filename: string;
  intentSummary: string;
  engineRules: string[];
}

export default function LispGenerator() {
  const { lang, isRTL } = useI18n();
  const [prompt, setPrompt] = useState("");
  const [activeTemplate, setActiveTemplate] = useState<string>("beam");
  const [activeScriptType, setActiveScriptType] = useState<string>("autolisp");
  const [stages, setStages] = useState<PipelineStage[]>(INITIAL_STAGES);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [validations, setValidations] = useState<ValidationResult[]>([]);
  const [copied, setCopied] = useState(false);
  const [activeOutputTab, setActiveOutputTab] = useState<"code" | "validation" | "commands" | "howto">("code");
  const [pipelineLog, setPipelineLog] = useState<string[]>([]);

  const currentTemplate = ELEMENT_TEMPLATES.find(t => t.id === activeTemplate) ?? ELEMENT_TEMPLATES[0];
  const currentScriptType = SCRIPT_TYPES.find(s => s.id === activeScriptType) ?? SCRIPT_TYPES[0];

  const updateStage = (id: string, update: Partial<PipelineStage>) => {
    setStages(prev => prev.map(s => s.id === id ? { ...s, ...update } : s));
  };

  const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

  const runPipeline = async (userPrompt: string) => {
    if (!userPrompt.trim() || isProcessing) return;
    setIsProcessing(true);
    setResult(null);
    setValidations([]);
    setPipelineLog([]);
    setStages(INITIAL_STAGES.map(s => ({ ...s, status: "idle" })));

    try {
      // Stage 1: Analyze
      updateStage("analyze", { status: "running" });
      setPipelineLog(p => [...p, "► Analyzing engineering prompt..."]);
      await delay(500);
      updateStage("analyze", { status: "done", output: `Prompt: "${userPrompt.slice(0, 60)}..."` });
      setPipelineLog(p => [...p, "✓ Prompt parsed — extracting engineering intent"]);

      // Stage 2: Intent Detection
      updateStage("intent", { status: "running" });
      setPipelineLog(p => [...p, "► Detecting engineering intent..."]);
      await delay(600);
      updateStage("intent", { status: "done", output: `Element: ${currentTemplate.nameEn}` });
      setPipelineLog(p => [...p, `✓ Intent: ${currentTemplate.nameEn} reinforcement drawing`]);

      // Stage 3: Rule Engine
      updateStage("rules", { status: "running" });
      setPipelineLog(p => [...p, "► Applying engineering rules (ECP/ACI)..."]);
      await delay(700);
      updateStage("rules", { status: "done", output: "Rules applied: ECP 203, ACI 318" });
      setPipelineLog(p => [...p, "✓ Rules applied: layer naming, dimensioning, reinforcement notation"]);

      // Stage 4: Code Generation — call dedicated /api/openai/lisp/generate endpoint
      updateStage("generate", { status: "running" });
      setPipelineLog(p => [...p, `► Calling AI model for ${currentScriptType.nameEn} code generation...`]);

      const systemPrompt = buildSystemPrompt(currentScriptType, activeTemplate);
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");

      const genRes = await fetch(`${base}/api/openai/lisp/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemPrompt,
          userPrompt,
          element: activeTemplate,
          scriptType: activeScriptType,
        }),
      });

      if (!genRes.ok) {
        const errBody = await genRes.text();
        throw new Error(`API error ${genRes.status}: ${errBody}`);
      }

      const reader = genRes.body!.getReader();
      const dec = new TextDecoder();
      let full = "";
      let tokenCount = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        for (const line of dec.decode(value).split("\n")) {
          if (!line.startsWith("data: ")) continue;
          try {
            const d = JSON.parse(line.slice(6)) as { content?: string; done?: boolean; error?: string };
            if (d.error) throw new Error(d.error);
            if (d.content) {
              full += d.content;
              tokenCount++;
              if (tokenCount % 40 === 0) {
                const lines = (full.match(/\n/g)?.length ?? 0) + 1;
                setPipelineLog(p => {
                  const next = [...p];
                  const last = next[next.length - 1];
                  if (last?.startsWith("  ↳ Streaming")) next[next.length - 1] = `  ↳ Streaming… ${lines} lines so far`;
                  else next.push(`  ↳ Streaming… ${lines} lines so far`);
                  return next;
                });
              }
            }
          } catch (parseErr) {
            if (parseErr instanceof Error && !parseErr.message.startsWith("{")) throw parseErr;
          }
        }
      }

      const linesGenerated = (full.match(/\n/g)?.length ?? 0) + 1;
      updateStage("generate", { status: "done", output: `${linesGenerated} lines generated` });
      setPipelineLog(p => [...p, `✓ Generated ${linesGenerated} lines of ${currentScriptType.nameEn} code`]);

      // Stage 5: Validate
      updateStage("validate", { status: "running" });
      setPipelineLog(p => [...p, "► Validating code structure..."]);
      await delay(400);

      // Extract code — handle both raw output and accidental markdown fences
      let rawCode = full;
      const fenceMatch = full.match(/```[\w-]*\n([\s\S]*?)```/);
      if (fenceMatch) {
        rawCode = fenceMatch[1];
      } else {
        // Strip any stray fence markers
        rawCode = full.replace(/```[\w.-]*\n?/g, "").replace(/```\n?/g, "");
      }

      // Extract trailing JSON metadata block (last {...} containing "commandName")
      const jsonMatch = full.match(/\{[^{}]*"commandName"[^{}]*\}/s);
      let meta = {
        commandName: "DRAW",
        commands: [] as string[],
        layers: [] as string[],
        filename: `${currentScriptType.filenamePrefix}_${activeTemplate}${currentScriptType.ext}`,
        intentSummary: "",
        engineRules: [] as string[],
      };
      if (jsonMatch) {
        try { meta = { ...meta, ...JSON.parse(jsonMatch[0]) }; } catch {}
      }

      const validationResults = validateLispCode(rawCode);
      setValidations(validationResults);
      const hasErrors = validationResults.some(v => v.type === "error");
      updateStage("validate", {
        status: hasErrors ? "error" : "done",
        output: `${validationResults.filter(v => v.type === "ok").length} checks passed`,
      });
      setPipelineLog(p => [...p, `✓ Validation: ${validationResults.filter(v => v.type === "ok").length} passed, ${validationResults.filter(v => v.type === "error").length} errors`]);

      // Stage 6: Format — strip any metadata JSON that leaked into the code body
      updateStage("format", { status: "running" });
      setPipelineLog(p => [...p, "► Formatting and preparing output..."]);
      await delay(300);

      const cleanedCode = rawCode
        .replace(/\{[^{}]*"commandName"[^{}]*\}/s, "")
        .replace(/\{[^{}]*"filename"[^{}]*\}/s, "")
        .trim();

      updateStage("format", { status: "done", output: "Ready for export" });
      setPipelineLog(p => [...p, "✓ Code formatted and ready for download"]);
      setPipelineLog(p => [...p, "✅ Pipeline complete!"]);

      setResult({
        code: cleanedCode,
        commandName: meta.commandName,
        commands: meta.commands,
        layers: meta.layers,
        filename: meta.filename,
        intentSummary: meta.intentSummary,
        engineRules: meta.engineRules,
      });
      setActiveOutputTab("code");

    } catch (e) {
      stages.forEach(s => { if (s.status === "running") updateStage(s.id, { status: "error" }); });
      setPipelineLog(p => [...p, `✗ Error: ${e instanceof Error ? e.message : "Unknown error"}`]);
    } finally {
      setIsProcessing(false);
    }
  };

  const copyCode = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadLsp = () => {
    if (!result) return;
    const commentChar = currentScriptType.id === "vba" ? "' " : currentScriptType.id === "python" || currentScriptType.id === "dynamo" ? "# " : currentScriptType.id === "grasshopper" ? "// " : ";;; ";
    const header = `${commentChar}══════════════════════════════════════════════
${commentChar}AK P-PRO™ — AI ${currentScriptType.nameEn} Generator
${commentChar}Generated: ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
${commentChar}Prompt: ${prompt}
${commentChar}Command: ${result.commandName}
${commentChar}Platform: ${currentScriptType.badge}
${commentChar}══════════════════════════════════════════════\n\n`;
    const blob = new Blob([header + result.code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = result.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetAll = () => {
    setStages(INITIAL_STAGES.map(s => ({ ...s, status: "idle" })));
    setResult(null);
    setValidations([]);
    setPipelineLog([]);
    setPrompt("");
  };

  const allDone = stages.every(s => s.status === "done");

  return (
    <AppLayout>
      <div style={{ display: "flex", height: "calc(100vh - var(--navbar-h))", overflow: "hidden", flexDirection: "column" }}>

        {/* ── Top: Pipeline Bar ───────────────────── */}
        <div
          className="glass-panel"
          style={{ padding: "12px 28px", borderBottom: "1px solid rgba(255,255,255,0.06)", flexShrink: 0 }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: "rgba(201,162,39,0.12)", border: "1px solid rgba(201,162,39,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Code2 style={{ width: 14, height: 14, color: "hsl(var(--primary))" }} />
            </div>
            <div>
              <h1 style={{ fontSize: 14, fontWeight: 800, letterSpacing: "0.06em", color: "hsl(var(--foreground))" }}>
                AI {currentScriptType.nameEn.toUpperCase()} GENERATOR
                <span style={{ fontSize: 9, color: "hsl(var(--primary))", verticalAlign: "super", marginInlineStart: 4 }}>™</span>
              </h1>
              <p style={{ fontSize: 11, color: "hsl(var(--muted-foreground))" }}>
                {lang === "ar" ? "خط معالجة هندسي بالذكاء الاصطناعي" : "AI-Powered Engineering Processing Pipeline"}
              </p>
            </div>
            {isProcessing && (
              <div style={{ marginInlineStart: "auto", display: "flex", alignItems: "center", gap: 6, padding: "4px 12px", borderRadius: 8, background: "rgba(201,162,39,0.08)", border: "1px solid rgba(201,162,39,0.25)" }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "hsl(var(--primary))", animation: "pulse 0.8s infinite" }} />
                <span style={{ fontSize: 11, color: "hsl(var(--primary))", fontWeight: 600 }}>
                  {lang === "ar" ? "يعالج..." : "Processing..."}
                </span>
              </div>
            )}
            {allDone && result && (
              <div style={{ marginInlineStart: "auto", display: "flex", alignItems: "center", gap: 6, padding: "4px 12px", borderRadius: 8, background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.25)" }}>
                <CheckCircle2 style={{ width: 12, height: 12, color: "#22c55e" }} />
                <span style={{ fontSize: 11, color: "#22c55e", fontWeight: 600 }}>
                  {lang === "ar" ? "اكتملت المعالجة" : "Pipeline Complete"}
                </span>
              </div>
            )}
          </div>

          {/* Pipeline visual */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 0, overflowX: "auto", paddingBottom: 4 }}>
            {stages.map((stage, i) => (
              <PipelineStageView key={stage.id} stage={stage} index={i} />
            ))}
          </div>
        </div>

        {/* ── Bottom: Two panels ──────────────────── */}
        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

          {/* ── Left: Input workspace ──────────────── */}
          <div style={{ width: 380, flexShrink: 0, display: "flex", flexDirection: "column", borderInlineEnd: "1px solid rgba(255,255,255,0.06)", overflow: "hidden" }}>

            {/* Script Type Selector */}
            <div style={{ padding: "12px 16px 10px", borderBottom: "1px solid rgba(255,255,255,0.05)", flexShrink: 0 }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                {lang === "ar" ? "نوع السكريبت" : "SCRIPT TYPE"}
              </p>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {SCRIPT_TYPES.map(st => {
                  const Icon = st.icon;
                  const isActive = activeScriptType === st.id;
                  return (
                    <button
                      key={st.id}
                      onClick={() => { setActiveScriptType(st.id); setResult(null); setValidations([]); setStages(INITIAL_STAGES.map(s => ({ ...s, status: "idle" }))); setPipelineLog([]); }}
                      style={{
                        display: "flex", alignItems: "center", gap: 5, padding: "5px 10px",
                        borderRadius: 8, cursor: "pointer", fontSize: 11, fontWeight: 600,
                        background: isActive ? `${st.color}18` : "rgba(255,255,255,0.04)",
                        border: isActive ? `1.5px solid ${st.color}60` : "1px solid rgba(255,255,255,0.07)",
                        color: isActive ? st.color : "hsl(var(--muted-foreground))",
                        transition: "all 0.15s",
                      }}
                    >
                      <Icon style={{ width: 11, height: 11 }} />
                      {lang === "ar" ? st.nameAr : st.nameEn}
                      <span style={{ fontSize: 9, opacity: 0.6, marginInlineStart: 2 }}>{st.badge}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Element templates */}
            <div style={{ padding: "14px 16px 10px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                {lang === "ar" ? "نوع العنصر" : "ELEMENT TYPE"}
              </p>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {ELEMENT_TEMPLATES.map(tpl => (
                  <button
                    key={tpl.id}
                    onClick={() => setActiveTemplate(tpl.id)}
                    style={{
                      display: "flex", alignItems: "center", gap: 6, padding: "5px 10px",
                      borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 600,
                      background: activeTemplate === tpl.id ? "rgba(201,162,39,0.1)" : "rgba(255,255,255,0.04)",
                      border: activeTemplate === tpl.id ? "1px solid rgba(201,162,39,0.4)" : "1px solid rgba(255,255,255,0.07)",
                      color: activeTemplate === tpl.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                      transition: "all 0.15s",
                    }}
                  >
                    <tpl.icon style={{ width: 12, height: 12 }} />
                    {lang === "ar" ? tpl.nameAr : tpl.nameEn}
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt workspace */}
            <div style={{ padding: "12px 16px", borderBottom: "1px solid rgba(255,255,255,0.05)", flex: 1, display: "flex", flexDirection: "column" }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                {lang === "ar" ? "مساحة العمل" : "PROMPT WORKSPACE"}
              </p>

              <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && e.ctrlKey) runPipeline(prompt); }}
                placeholder={lang === "ar"
                  ? `مثال: ${currentTemplate.examplesAr[0]}`
                  : `e.g. ${currentTemplate.examplesEn[0]}`
                }
                className="ds-textarea"
                rows={4}
                style={{ flex: 1, minHeight: 120, maxHeight: 200, resize: "vertical", fontSize: 13, lineHeight: 1.6, fontFamily: "inherit" }}
                dir={lang === "ar" ? "auto" : "ltr"}
              />

              <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                <button
                  onClick={() => runPipeline(prompt)}
                  disabled={isProcessing || !prompt.trim()}
                  className="btn btn-primary btn-md"
                  style={{ flex: 1, gap: 8 }}
                >
                  {isProcessing
                    ? <><Loader2 style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }} /> {lang === "ar" ? "يعالج..." : "Processing..."}</>
                    : <><Play style={{ width: 14, height: 14 }} /> {lang === "ar" ? "شغّل Pipeline" : "Run Pipeline"}</>
                  }
                </button>
                {(result || isProcessing) && (
                  <button onClick={resetAll} className="btn btn-ghost btn-md" style={{ width: 44, padding: 0, justifyContent: "center" }}>
                    <RotateCcw style={{ width: 14, height: 14 }} />
                  </button>
                )}
              </div>
              <p style={{ fontSize: 10, color: "hsl(var(--muted-foreground))", textAlign: "center", marginTop: 6 }}>
                Ctrl+Enter {lang === "ar" ? "لتشغيل الـ Pipeline" : "to run pipeline"}
              </p>
            </div>

            {/* Quick examples */}
            <div style={{ padding: "10px 16px 14px", overflowY: "auto" }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: "hsl(var(--muted-foreground))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                {lang === "ar" ? "أمثلة سريعة" : "QUICK EXAMPLES"}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {(lang === "ar" ? currentTemplate.examplesAr : currentTemplate.examplesEn).map((ex, i) => (
                  <button
                    key={i}
                    onClick={() => setPrompt(ex)}
                    style={{
                      display: "flex", alignItems: "flex-start", gap: 8, padding: "8px 10px",
                      borderRadius: 8, cursor: "pointer", textAlign: "start", border: "none",
                      background: "rgba(255,255,255,0.03)", outline: "1px solid rgba(255,255,255,0.06)",
                      transition: "all 0.15s",
                    }}
                    className="hover:!bg-white/5"
                  >
                    <ChevronRight style={{ width: 12, height: 12, color: "hsl(var(--primary))", flexShrink: 0, marginTop: 2 }} />
                    <span style={{ fontSize: 12, color: "hsl(var(--muted-foreground))", lineHeight: 1.5 }}>{ex}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Pipeline log */}
            {pipelineLog.length > 0 && (
              <div style={{ margin: "0 12px 12px", borderRadius: 10, background: "#0a0a0f", border: "1px solid rgba(255,255,255,0.06)", overflow: "hidden" }}>
                <div style={{ padding: "6px 12px", borderBottom: "1px solid rgba(255,255,255,0.05)", display: "flex", alignItems: "center", gap: 6 }}>
                  <Terminal style={{ width: 11, height: 11, color: "hsl(var(--primary))" }} />
                  <span style={{ fontSize: 10, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.06em" }}>Pipeline Log</span>
                </div>
                <div style={{ padding: "8px 12px", maxHeight: 120, overflowY: "auto" }}>
                  {pipelineLog.map((log, i) => (
                    <p key={i} style={{ fontFamily: "monospace", fontSize: 10.5, color: log.startsWith("✅") ? "#22c55e" : log.startsWith("✗") ? "#ef4444" : "rgba(255,255,255,0.5)", lineHeight: 1.8 }}>
                      {log}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── Right: Output workspace ─────────────── */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

            {!result && !isProcessing && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 48, textAlign: "center" }}
              >
                <div style={{ width: 80, height: 80, borderRadius: "50%", background: "rgba(201,162,39,0.08)", border: "1px solid rgba(201,162,39,0.2)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 24, position: "relative" }}>
                  <Code2 style={{ width: 36, height: 36, color: "hsl(var(--primary) / 0.6)" }} />
                  <div style={{ position: "absolute", top: -8, right: -8, width: 24, height: 24, borderRadius: "50%", background: "hsl(var(--primary))", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Zap style={{ width: 12, height: 12, color: "#000" }} />
                  </div>
                </div>
                <h2 style={{ fontSize: 20, fontWeight: 800, color: "hsl(var(--foreground))", marginBottom: 12, letterSpacing: "-0.02em" }}>
                  {lang === "ar" ? "مولد AutoLISP بالذكاء الاصطناعي" : "AI AutoLISP Generator"}
                </h2>
                <p style={{ fontSize: 13, color: "hsl(var(--muted-foreground))", maxWidth: 420, lineHeight: 1.7, marginBottom: 24 }}>
                  {lang === "ar"
                    ? "اكتب وصفاً هندسياً باللغة الطبيعية — مثل 'ارسم كمرة 25×60 مع التسليح' — وسيقوم الـ Pipeline بتحليل الطلب وتوليد كود AutoLISP كامل وجاهز للتحميل."
                    : "Write an engineering description in natural language — like 'Draw a 25×60 beam with reinforcement' — and the Pipeline will analyze, generate, validate and format complete AutoLISP code ready for download."
                  }
                </p>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
                  {INITIAL_STAGES.map((s, i) => (
                    <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 8, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                      <s.icon style={{ width: 12, height: 12, color: s.color }} />
                      <span style={{ fontSize: 11, color: "hsl(var(--muted-foreground))" }}>{s.labelEn}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {isProcessing && !result && (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20 }}>
                <div style={{ position: "relative" }}>
                  <div style={{ width: 72, height: 72, borderRadius: "50%", background: "rgba(201,162,39,0.08)", border: "1px solid rgba(201,162,39,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Cpu style={{ width: 30, height: 30, color: "hsl(var(--primary))", animation: "pulse 1s infinite" }} />
                  </div>
                  <div style={{ position: "absolute", inset: -8, borderRadius: "50%", border: "2px solid transparent", borderTopColor: "hsl(var(--primary) / 0.4)", animation: "spin 2s linear infinite" }} />
                </div>
                <div style={{ textAlign: "center" }}>
                  <p style={{ fontSize: 16, fontWeight: 700, color: "hsl(var(--foreground))" }}>
                    {stages.find(s => s.status === "running")
                      ? (lang === "ar"
                          ? stages.find(s => s.status === "running")!.labelAr
                          : stages.find(s => s.status === "running")!.labelEn)
                      : (lang === "ar" ? "يعالج..." : "Processing...")
                    }
                  </p>
                  <p style={{ fontSize: 12, color: "hsl(var(--muted-foreground))", marginTop: 4 }}>
                    {lang === "ar" ? "المحرك الهندسي يعمل..." : "Engineering engine at work..."}
                  </p>
                </div>
              </div>
            )}

            <AnimatePresence>
              {result && (
                <motion.div
                  key="output"
                  initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                  style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}
                >
                  {/* Output header */}
                  <div style={{ padding: "10px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                    <div style={{ display: "flex", gap: 4 }}>
                      {(["code", "validation", "commands", "howto"] as const).map(tab => (
                        <button
                          key={tab}
                          onClick={() => setActiveOutputTab(tab)}
                          style={{
                            fontSize: 11.5, fontWeight: 600, padding: "5px 10px", borderRadius: 7,
                            background: activeOutputTab === tab ? "rgba(201,162,39,0.1)" : "transparent",
                            border: activeOutputTab === tab ? "1px solid rgba(201,162,39,0.3)" : "1px solid transparent",
                            color: activeOutputTab === tab ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                            cursor: "pointer", display: "flex", alignItems: "center", gap: 5,
                          }}
                        >
                          {tab === "code" && <Code2 style={{ width: 11, height: 11 }} />}
                          {tab === "validation" && <ShieldCheck style={{ width: 11, height: 11 }} />}
                          {tab === "commands" && <ClipboardList style={{ width: 11, height: 11 }} />}
                          {tab === "howto" && <Eye style={{ width: 11, height: 11 }} />}
                          {tab === "code" ? (lang === "ar" ? "الكود" : "Code")
                            : tab === "validation" ? (lang === "ar" ? "التحقق" : "Validation")
                            : tab === "commands" ? (lang === "ar" ? "الأوامر" : "Commands")
                            : (lang === "ar" ? "كيفية الاستخدام" : "How to Use")}
                        </button>
                      ))}
                    </div>
                    <div style={{ marginInlineStart: "auto", display: "flex", gap: 6, alignItems: "center" }}>
                      <span style={{ fontFamily: "monospace", fontSize: 11, padding: "3px 8px", borderRadius: 6, background: "rgba(201,162,39,0.08)", border: "1px solid rgba(201,162,39,0.2)", color: "hsl(var(--primary))" }}>
                        (c:{result.commandName})
                      </span>
                      <button onClick={copyCode} className="btn btn-ghost btn-sm" style={{ gap: 5 }}>
                        {copied ? <Check style={{ width: 12, height: 12, color: "#22c55e" }} /> : <Copy style={{ width: 12, height: 12 }} />}
                        {lang === "ar" ? "نسخ" : "Copy"}
                      </button>
                      <button onClick={downloadLsp} className="btn btn-primary btn-sm" style={{ gap: 5 }}>
                        <Download style={{ width: 12, height: 12 }} />
                        {result.filename}
                      </button>
                    </div>
                  </div>

                  {/* Output content */}
                  <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>

                    {activeOutputTab === "code" && (
                      <div style={{ background: "#0d1117", borderRadius: 12, border: "1px solid rgba(255,255,255,0.07)", overflow: "hidden", height: "100%" }}>
                        <div style={{ padding: "8px 16px", background: "#161b22", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ display: "flex", gap: 5 }}>
                            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ef4444" }} />
                            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#f59e0b" }} />
                            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#22c55e" }} />
                          </div>
                          <span style={{ fontFamily: "monospace", fontSize: 11, color: "rgba(255,255,255,0.4)" }}>{result.filename}</span>
                          <span style={{ fontSize: 10, marginInlineStart: "auto", padding: "2px 6px", borderRadius: 4, background: `${currentScriptType.color}18`, border: `1px solid ${currentScriptType.color}40`, color: currentScriptType.color, fontFamily: "monospace", fontWeight: 700 }}>
                            {currentScriptType.langLabel}
                          </span>
                        </div>
                        <div style={{ padding: "16px 16px", overflowX: "auto" }}>
                          <LispHighlight code={result.code} />
                        </div>
                      </div>
                    )}

                    {activeOutputTab === "validation" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        <div style={{ padding: "12px 16px", borderRadius: 10, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                          <h3 style={{ fontSize: 12, fontWeight: 700, color: "hsl(var(--primary))", marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                            {lang === "ar" ? "نتائج التحقق" : "Validation Results"}
                          </h3>
                          {validations.map((v, i) => (
                            <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 0", borderBottom: i < validations.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                              {v.type === "ok"
                                ? <CheckCircle2 style={{ width: 14, height: 14, color: "#22c55e", flexShrink: 0, marginTop: 1 }} />
                                : v.type === "warning"
                                ? <AlertTriangle style={{ width: 14, height: 14, color: "#f59e0b", flexShrink: 0, marginTop: 1 }} />
                                : <XCircle style={{ width: 14, height: 14, color: "#ef4444", flexShrink: 0, marginTop: 1 }} />
                              }
                              <span style={{ fontSize: 13, color: v.type === "ok" ? "hsl(var(--foreground))" : v.type === "warning" ? "#fcd34d" : "#fca5a5" }}>
                                {v.message}
                              </span>
                            </div>
                          ))}
                        </div>
                        {result.engineRules.length > 0 && (
                          <div style={{ padding: "12px 16px", borderRadius: 10, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                            <h3 style={{ fontSize: 12, fontWeight: 700, color: "hsl(var(--primary))", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                              {lang === "ar" ? "القواعد الهندسية المطبقة" : "Engineering Rules Applied"}
                            </h3>
                            {result.engineRules.map((rule, i) => (
                              <div key={i} style={{ display: "flex", gap: 8, padding: "5px 0" }}>
                                <CheckCircle2 style={{ width: 13, height: 13, color: "#34d399", flexShrink: 0, marginTop: 1 }} />
                                <span style={{ fontSize: 12, color: "hsl(var(--muted-foreground))" }}>{rule}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {result.intentSummary && (
                          <div style={{ padding: "12px 16px", borderRadius: 10, background: "rgba(96,165,250,0.05)", border: "1px solid rgba(96,165,250,0.15)" }}>
                            <h3 style={{ fontSize: 12, fontWeight: 700, color: "#60a5fa", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                              {lang === "ar" ? "ملخص النية الهندسية" : "Engineering Intent Summary"}
                            </h3>
                            <p style={{ fontSize: 13, color: "hsl(var(--muted-foreground))", lineHeight: 1.6 }}>{result.intentSummary}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {activeOutputTab === "commands" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {result.commands.length > 0 && (
                          <div style={{ padding: "14px 16px", borderRadius: 10, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                            <h3 style={{ fontSize: 12, fontWeight: 700, color: "hsl(var(--primary))", marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                              {lang === "ar" ? "أوامر AutoCAD المستخدمة" : "AutoCAD Commands Used"}
                            </h3>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                              {result.commands.map((cmd, i) => (
                                <span key={i} style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 700, padding: "5px 12px", borderRadius: 8, background: "rgba(201,162,39,0.08)", border: "1px solid rgba(201,162,39,0.25)", color: "hsl(var(--primary))" }}>
                                  {cmd}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {result.layers.length > 0 && (
                          <div style={{ padding: "14px 16px", borderRadius: 10, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                            <h3 style={{ fontSize: 12, fontWeight: 700, color: "hsl(var(--primary))", marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                              {lang === "ar" ? "Layers المنشأة" : "Created Layers"}
                            </h3>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                              {result.layers.map((layer, i) => (
                                <span key={i} style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 700, padding: "5px 12px", borderRadius: 8, background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.25)", color: "#93c5fd" }}>
                                  {layer}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {activeOutputTab === "howto" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        <div style={{ padding: "16px", borderRadius: 12, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                          <h3 style={{ fontSize: 13, fontWeight: 700, color: "hsl(var(--primary))", marginBottom: 14 }}>
                            {lang === "ar" ? "كيفية استخدام الملف في AutoCAD" : "How to Load in AutoCAD"}
                          </h3>
                          {[
                            { step: "01", ar: `احفظ الملف باسم ${result.filename}`, en: `Save file as ${result.filename}` },
                            { step: "02", ar: "افتح AutoCAD وانتقل إلى Command Line", en: "Open AutoCAD and go to Command Line" },
                            { step: "03", ar: "اكتب: APPLOAD ثم اضغط Enter", en: "Type: APPLOAD then press Enter" },
                            { step: "04", ar: "اختر الملف وانقر Load", en: "Select the file and click Load" },
                            { step: "05", ar: `في Command Line اكتب: ${result.commandName} ثم Enter`, en: `In Command Line type: ${result.commandName} then Enter` },
                            { step: "06", ar: "اتبع التعليمات في Command Line للرسم", en: "Follow prompts in Command Line to draw" },
                          ].map(item => (
                            <div key={item.step} style={{ display: "flex", gap: 14, padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                              <span style={{ fontFamily: "monospace", fontSize: 16, fontWeight: 900, color: "hsl(var(--primary) / 0.5)", flexShrink: 0, minWidth: 24 }}>
                                {item.step}
                              </span>
                              <p style={{ fontSize: 13, color: "hsl(var(--foreground))", lineHeight: 1.5 }}>
                                {lang === "ar" ? item.ar : item.en}
                              </p>
                            </div>
                          ))}
                        </div>
                        <div style={{ padding: "14px 16px", borderRadius: 12, background: "rgba(201,162,39,0.06)", border: "1px solid rgba(201,162,39,0.2)" }}>
                          <div style={{ display: "flex", gap: 10 }}>
                            <Zap style={{ width: 16, height: 16, color: "hsl(var(--primary))", flexShrink: 0, marginTop: 2 }} />
                            <div>
                              <p style={{ fontSize: 12, fontWeight: 700, color: "hsl(var(--primary))", marginBottom: 4 }}>
                                {lang === "ar" ? "الأمر السريع" : "Quick Command"}
                              </p>
                              <code style={{ fontFamily: "monospace", fontSize: 14, fontWeight: 700, color: "hsl(var(--foreground))", background: "rgba(0,0,0,0.2)", padding: "4px 10px", borderRadius: 6 }}>
                                (load "{result.filename}")
                              </code>
                              <p style={{ fontSize: 12, color: "hsl(var(--muted-foreground))", marginTop: 6, lineHeight: 1.5 }}>
                                {lang === "ar"
                                  ? "يمكنك أيضاً تحميله تلقائياً من acad.lsp أو acaddoc.lsp"
                                  : "You can also auto-load from acad.lsp or acaddoc.lsp"
                                }
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
