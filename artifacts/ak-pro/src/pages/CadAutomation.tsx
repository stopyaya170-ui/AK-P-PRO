import { AppLayout } from "@/components/layout/AppLayout";
import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Code2, Download, Copy, Check, Loader2, ChevronRight,
  Terminal, Cpu, FileCode, Zap, Layers, Box,
  GitBranch, Settings2, Play, RotateCcw, AlertTriangle,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type ScriptType = "autolisp" | "vba" | "python" | "script" | "dynamo" | "revit-api" | "grasshopper";
type ElementType = "beam" | "slab" | "column" | "footing" | "stair" | "ramp" | "wall" | "retaining" | "hollow-block" | "flat-slab" | "custom";

interface GeneratedScript {
  code: string;
  explanation: string;
  commands: string[];
  layers: string[];
  filename: string;
}

const SCRIPT_TYPES: Array<{ id: ScriptType; name: string; ext: string; badge: string; color: string; icon: React.ElementType }> = [
  { id: "autolisp",   name: "AutoLISP",       ext: ".lsp",  badge: "AutoCAD",  color: "#C9A227", icon: Code2 },
  { id: "vba",        name: "VBA Macro",       ext: ".bas",  badge: "AutoCAD",  color: "#217346", icon: FileCode },
  { id: "python",     name: "Python CAD",      ext: ".py",   badge: "AutoCAD",  color: "#3776AB", icon: Terminal },
  { id: "script",     name: "ACScript",        ext: ".scr",  badge: "AutoCAD",  color: "#8B5CF6", icon: Play },
  { id: "dynamo",     name: "Dynamo Script",   ext: ".dyn",  badge: "Revit",    color: "#4285F4", icon: GitBranch },
  { id: "revit-api",  name: "Revit API",       ext: ".cs",   badge: "Revit",    color: "#0070C0", icon: Cpu },
  { id: "grasshopper",name: "Grasshopper",     ext: ".gh",   badge: "Rhino",    color: "#87A646", icon: Layers },
];

const ELEMENT_TYPES: Array<{ id: ElementType; nameAr: string; nameEn: string; icon: React.ElementType }> = [
  { id: "beam",         nameAr: "كمرة (Beam)",          nameEn: "Beam",           icon: Box },
  { id: "slab",         nameAr: "بلاطة (Slab)",          nameEn: "Slab",           icon: Layers },
  { id: "flat-slab",    nameAr: "بلاطة مسطحة",           nameEn: "Flat Slab",      icon: Layers },
  { id: "hollow-block", nameAr: "بلاطة هولو بلوك",       nameEn: "Hollow Block",   icon: Layers },
  { id: "column",       nameAr: "عمود (Column)",         nameEn: "Column",         icon: Box },
  { id: "footing",      nameAr: "قاعدة (Footing)",       nameEn: "Footing",        icon: Box },
  { id: "stair",        nameAr: "سلم (Stair)",           nameEn: "Stair",          icon: Box },
  { id: "ramp",         nameAr: "رامب (Ramp)",           nameEn: "Ramp",           icon: Box },
  { id: "wall",         nameAr: "حائط (Wall)",           nameEn: "Wall",           icon: Box },
  { id: "retaining",    nameAr: "حائط استنادي",           nameEn: "Retaining Wall", icon: Box },
  { id: "custom",       nameAr: "مخصص (Custom)",         nameEn: "Custom",         icon: Settings2 },
];

const QUICK_PROMPTS = [
  {
    ar: "ارسم كمرة 25×60 مع توزيع حديد سفلي 5⌀16 وعلوي 3⌀16 وكانات ⌀8 كل 15 سم",
    en: "Draw a 25×60 beam with 5⌀16 bottom bars, 3⌀16 top bars and ⌀8 stirrups at 15cm spacing",
  },
  {
    ar: "ارسم بلاطة hollow block سماكة 25 سم مع أعصاب تلقائية وأبعاد",
    en: "Draw a 25cm hollow block slab with automatic ribs and dimensions",
  },
  {
    ar: "ارسم عمود مستطيل 30×50 مع 8⌀18 وكانات مزدوجة",
    en: "Draw a 30×50 rectangular column with 8⌀18 and double stirrups",
  },
  {
    ar: "ارسم سلم بدرجات 30×17 بحر 3 متر مع تسليح كامل",
    en: "Draw stairs 30×17 tread×riser, 3m span with full reinforcement",
  },
  {
    ar: "ارسم قاعدة منفردة 2×2×0.5 متر مع تسليح شبكي سفلي",
    en: "Draw an isolated footing 2×2×0.5m with bottom mesh reinforcement",
  },
];

function SyntaxHighlight({ code, lang }: { code: string; lang: ScriptType }) {
  const keywords: Record<string, string[]> = {
    autolisp: ["defun", "command", "setq", "if", "cond", "let", "while", "foreach", "car", "cdr", "cons", "list", "getpoint", "getreal", "getstring", "princ", "prompt", "c:", "entmake", "entmod", "ssget", "nil", "T"],
    vba: ["Sub", "End", "Dim", "As", "String", "Integer", "Double", "Boolean", "If", "Then", "Else", "For", "Next", "Do", "Loop", "Set", "New", "Function", "Call", "With", "Select", "Case", "Public", "Private"],
    python: ["def", "class", "import", "from", "return", "if", "else", "elif", "for", "while", "in", "not", "and", "or", "True", "False", "None", "print", "self", "try", "except", "with", "as"],
    script: ["LINE", "CIRCLE", "ARC", "PLINE", "TEXT", "MTEXT", "LAYER", "NEW", "SET", "COLOR", "LTYPE", "ZOOM", "EXTENTS"],
    "revit-api": ["using", "public", "private", "class", "void", "return", "if", "else", "for", "foreach", "new", "var", "string", "int", "double", "bool", "null", "true", "false"],
    dynamo: [],
    grasshopper: [],
  };

  const kws = keywords[lang] ?? [];
  const lines = code.split("\n");

  return (
    <pre
      style={{
        fontFamily: "monospace",
        fontSize: 12,
        lineHeight: 1.7,
        color: "#e2e8f0",
        margin: 0,
        whiteSpace: "pre-wrap",
        wordBreak: "break-word",
      }}
    >
      {lines.map((line, li) => (
        <div key={li} style={{ display: "flex", gap: 12 }}>
          <span style={{ color: "rgba(255,255,255,0.2)", userSelect: "none", minWidth: 28, textAlign: "right", flexShrink: 0 }}>
            {li + 1}
          </span>
          <span>
            {line.split(/(\s+)/).map((token, ti) => {
              const isComment = token.startsWith(";") || token.startsWith("//") || token.startsWith("#");
              const isString = /^["'].*["']$/.test(token);
              const isNumber = /^\d+\.?\d*$/.test(token);
              const isKw = kws.includes(token.trim());
              let color = "#e2e8f0";
              if (isComment) color = "#6b7280";
              else if (isString) color = "#86efac";
              else if (isNumber) color = "#93c5fd";
              else if (isKw) color = "#C9A227";
              return <span key={ti} style={{ color }}>{token}</span>;
            })}
          </span>
        </div>
      ))}
    </pre>
  );
}

export default function CadAutomation() {
  const { t, lang, isRTL } = useI18n();
  const [scriptType, setScriptType] = useState<ScriptType>("autolisp");
  const [elementType, setElementType] = useState<ElementType>("beam");
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<GeneratedScript | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"code" | "explanation" | "commands">("code");

  const currentScriptType = SCRIPT_TYPES.find(s => s.id === scriptType)!;

  const buildSystemPrompt = () => {
    const typeMap: Record<ScriptType, string> = {
      autolisp: `You are an expert AutoLISP programmer for AutoCAD. Generate professional AutoLISP (.lsp) code.
Rules:
- Always define commands with (defun c:COMMANDNAME () ...)
- Use proper error handling with (vl-catch-all-apply)
- Add proper layer creation (color, linetype)
- Include user prompts with (getpoint), (getreal), (getstring)
- Add dimensions using (command "DIM" ...)
- Comment the code with ; comments
- End with (princ) to suppress echo
- Generate REAL functional code, not pseudocode`,
      vba: `You are an expert AutoCAD VBA programmer. Generate professional VBA macro code.
- Use ThisDrawing object
- Proper error handling with On Error GoTo
- Add real AutoCAD API calls`,
      python: `You are an expert AutoCAD Python programmer. Generate professional pyautocad or comtypes code.
- Import proper libraries
- Use real AutoCAD COM interface`,
      script: `You are an expert AutoCAD Script (.scr) writer. Generate script files.
- Each line is a command or parameter
- Use proper AutoCAD command syntax`,
      "revit-api": `You are an expert Revit API programmer using C#. Generate professional Revit API code.
- Use proper Revit API namespaces
- Include IExternalCommand implementation
- Use transactions properly`,
      dynamo: `You are an expert Dynamo script designer. Describe the node connections clearly.`,
      grasshopper: `You are an expert Grasshopper script designer. Describe the component connections clearly.`,
    };

    return typeMap[scriptType];
  };

  const generateScript = async () => {
    if (!prompt.trim()) return;
    setGenerating(true);
    setError(null);
    setResult(null);

    const sysPrompt = buildSystemPrompt();
    const elementInfo = ELEMENT_TYPES.find(e => e.id === elementType);
    const elemName = lang === "ar" ? elementInfo?.nameAr : elementInfo?.nameEn;

    const fullPrompt = `${sysPrompt}

Element Type: ${elemName}
Script Type: ${currentScriptType.name}

User Request: ${prompt}

Generate the complete ${currentScriptType.name} code. Then provide:
1. The complete code block (wrapped in \`\`\`${scriptType}\n...\n\`\`\`)
2. A JSON object at the end with this exact structure:
{"explanation": "brief explanation", "commands": ["cmd1","cmd2"], "layers": ["layer1","layer2"], "filename": "suggested_filename${currentScriptType.ext}"}`;

    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/openai/conversations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: `CAD Script: ${prompt.slice(0, 40)}` }),
      });
      const conv = await res.json() as { id: number };

      const msgRes = await fetch(`${base}/api/openai/conversations/${conv.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: fullPrompt }),
      });

      const reader = msgRes.body!.getReader();
      const dec = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        for (const line of dec.decode(value).split("\n")) {
          if (!line.startsWith("data: ")) continue;
          try {
            const d = JSON.parse(line.slice(6)) as { content?: string; done?: boolean };
            if (d.content) full += d.content;
          } catch {}
        }
      }

      const codeMatch = full.match(/```[\w-]*\n([\s\S]*?)```/);
      const jsonMatch = full.match(/\{[\s\S]*"explanation"[\s\S]*\}/);

      let parsed = { explanation: "", commands: [], layers: [], filename: `script${currentScriptType.ext}` };
      if (jsonMatch) {
        try { parsed = { ...parsed, ...JSON.parse(jsonMatch[0]) }; } catch {}
      }

      setResult({
        code: codeMatch?.[1] ?? full.replace(/```[\w-]*\n?/g, "").replace(/```\n?/g, "").trim(),
        explanation: parsed.explanation || "Script generated successfully.",
        commands: parsed.commands || [],
        layers: parsed.layers || [],
        filename: parsed.filename || `script${currentScriptType.ext}`,
      });
      setActiveTab("code");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const copyCode = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadScript = () => {
    if (!result) return;
    const blob = new Blob([result.code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = result.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppLayout>
      <div style={{ display: "flex", height: "calc(100vh - var(--navbar-h))", overflow: "hidden" }}>

        {/* ── Left sidebar ───────────────────────── */}
        <motion.aside
          initial={{ x: isRTL ? 16 : -16, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="glass-panel"
          style={{ width: 220, flexShrink: 0, display: "flex", flexDirection: "column", borderInlineEnd: "1px solid rgba(255,255,255,0.06)", overflowY: "auto" }}
        >
          {/* Script Type */}
          <div style={{ padding: "14px 12px 10px" }}>
            <p className="ds-caption" style={{ color: "hsl(var(--primary))", marginBottom: 10, letterSpacing: "0.08em" }}>
              {lang === "ar" ? "نوع السكريبت" : "SCRIPT TYPE"}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {SCRIPT_TYPES.map(st => (
                <button
                  key={st.id}
                  onClick={() => setScriptType(st.id)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
                    borderRadius: 10, cursor: "pointer", textAlign: "start", border: "none",
                    background: scriptType === st.id ? `${st.color}18` : "transparent",
                    outline: scriptType === st.id ? `1px solid ${st.color}40` : "1px solid transparent",
                    transition: "all 0.15s",
                  }}
                >
                  <st.icon style={{ width: 13, height: 13, color: scriptType === st.id ? st.color : "hsl(var(--muted-foreground))", flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 12, fontWeight: 600, color: scriptType === st.id ? st.color : "hsl(var(--foreground))", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{st.name}</p>
                    <p style={{ fontSize: 10, color: "hsl(var(--muted-foreground))" }}>{st.badge}</p>
                  </div>
                  <span style={{ fontSize: 10, fontFamily: "monospace", color: scriptType === st.id ? st.color : "hsl(var(--muted-foreground))", flexShrink: 0 }}>{st.ext}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "4px 0" }} />

          {/* Element Type */}
          <div style={{ padding: "10px 12px 14px" }}>
            <p className="ds-caption" style={{ color: "hsl(var(--primary))", marginBottom: 10, letterSpacing: "0.08em" }}>
              {lang === "ar" ? "نوع العنصر" : "ELEMENT TYPE"}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {ELEMENT_TYPES.map(et => (
                <button
                  key={et.id}
                  onClick={() => setElementType(et.id)}
                  style={{
                    display: "flex", alignItems: "center", gap: 8, padding: "6px 10px",
                    borderRadius: 8, cursor: "pointer", textAlign: "start", border: "none",
                    background: elementType === et.id ? "rgba(201,162,39,0.1)" : "transparent",
                    outline: elementType === et.id ? "1px solid rgba(201,162,39,0.35)" : "1px solid transparent",
                    transition: "all 0.15s",
                  }}
                >
                  <et.icon style={{ width: 12, height: 12, color: elementType === et.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))", flexShrink: 0 }} />
                  <span style={{ fontSize: 11.5, fontWeight: 500, color: elementType === et.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))" }}>
                    {lang === "ar" ? et.nameAr : et.nameEn}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </motion.aside>

        {/* ── Center ─────────────────────────────── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* Header bar */}
          <div className="glass-panel" style={{ padding: "12px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
            <div
              style={{ width: 36, height: 36, borderRadius: 10, background: `${currentScriptType.color}18`, border: `1px solid ${currentScriptType.color}35`, display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              <currentScriptType.icon style={{ width: 18, height: 18, color: currentScriptType.color }} />
            </div>
            <div>
              <h1 style={{ fontSize: 15, fontWeight: 700, color: "hsl(var(--foreground))" }}>
                {lang === "ar" ? "مولد السكريبت الهندسي" : "Engineering Script Generator"}
              </h1>
              <p style={{ fontSize: 12, color: "hsl(var(--muted-foreground))" }}>
                {currentScriptType.name} · {currentScriptType.badge} · {currentScriptType.ext}
              </p>
            </div>
            <div style={{ marginInlineStart: "auto", display: "flex", gap: 6 }}>
              <span style={{ fontSize: 10, fontWeight: 600, padding: "3px 8px", borderRadius: 6, background: `${currentScriptType.color}18`, border: `1px solid ${currentScriptType.color}30`, color: currentScriptType.color }}>
                {currentScriptType.badge}
              </span>
              <span style={{ fontSize: 10, fontWeight: 600, padding: "3px 8px", borderRadius: 6, background: "rgba(201,162,39,0.08)", border: "1px solid rgba(201,162,39,0.25)", color: "hsl(var(--primary))" }}>
                AI-Powered
              </span>
            </div>
          </div>

          {/* Prompt area */}
          <div style={{ padding: "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", flexShrink: 0 }}>
            <div style={{ marginBottom: 10 }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: "hsl(var(--muted-foreground))", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                {lang === "ar" ? "صف ما تريد" : "Describe what you need"}
              </p>
              <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && e.ctrlKey) generateScript(); }}
                placeholder={lang === "ar"
                  ? `مثال: اعمل ${currentScriptType.name} يرسم ${ELEMENT_TYPES.find(e => e.id === elementType)?.nameAr} بمقاسات محددة مع التسليح...`
                  : `e.g. Create a ${currentScriptType.name} that draws a ${ELEMENT_TYPES.find(e => e.id === elementType)?.nameEn} with specific dimensions and reinforcement...`
                }
                className="ds-textarea"
                rows={3}
                style={{ width: "100%", resize: "vertical", minHeight: 80, maxHeight: 150 }}
                dir={lang === "ar" ? "auto" : "ltr"}
              />
            </div>

            {/* Quick prompts */}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
              {QUICK_PROMPTS.slice(0, 3).map((qp, i) => (
                <button
                  key={i}
                  onClick={() => setPrompt(lang === "ar" ? qp.ar : qp.en)}
                  style={{
                    fontSize: 11, padding: "4px 10px", borderRadius: 8,
                    background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                    color: "hsl(var(--muted-foreground))", cursor: "pointer", transition: "all 0.15s",
                    display: "flex", alignItems: "center", gap: 4,
                  }}
                >
                  <Zap style={{ width: 10, height: 10, color: "hsl(var(--primary))" }} />
                  {(lang === "ar" ? qp.ar : qp.en).slice(0, 40)}...
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                onClick={generateScript}
                disabled={generating || !prompt.trim()}
                className="btn btn-primary btn-md"
                style={{ gap: 8, background: currentScriptType.color, borderColor: currentScriptType.color }}
              >
                {generating
                  ? <><Loader2 style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }} /> {lang === "ar" ? "جارٍ التوليد..." : "Generating..."}</>
                  : <><Code2 style={{ width: 14, height: 14 }} /> {lang === "ar" ? "توليد السكريبت" : "Generate Script"}</>
                }
              </button>
              {result && (
                <button onClick={() => { setResult(null); setPrompt(""); }} className="btn btn-ghost btn-md" style={{ gap: 6 }}>
                  <RotateCcw style={{ width: 13, height: 13 }} />
                  {lang === "ar" ? "إعادة" : "Reset"}
                </button>
              )}
              <span style={{ fontSize: 11, color: "hsl(var(--muted-foreground))", marginInlineStart: "auto" }}>
                {lang === "ar" ? "Ctrl+Enter للتوليد" : "Ctrl+Enter to generate"}
              </span>
            </div>
          </div>

          {/* Output area */}
          <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            {error && (
              <div style={{ margin: 16, padding: "12px 16px", borderRadius: 10, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", display: "flex", gap: 10, alignItems: "center" }}>
                <AlertTriangle style={{ width: 16, height: 16, color: "#ef4444", flexShrink: 0 }} />
                <p style={{ fontSize: 13, color: "#ef4444" }}>{error}</p>
              </div>
            )}

            {!result && !generating && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 32, textAlign: "center" }}
              >
                <div style={{ width: 72, height: 72, borderRadius: "50%", background: `${currentScriptType.color}10`, border: `1px solid ${currentScriptType.color}25`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
                  <currentScriptType.icon style={{ width: 32, height: 32, color: currentScriptType.color }} />
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "hsl(var(--foreground))", marginBottom: 8 }}>
                  {lang === "ar" ? "مولد السكريبت الهندسي" : "Engineering Script Generator"}
                </h3>
                <p style={{ fontSize: 13, color: "hsl(var(--muted-foreground))", maxWidth: 400, lineHeight: 1.6 }}>
                  {lang === "ar"
                    ? "صف العنصر الهندسي الذي تريد رسمه بالتفصيل — الأبعاد والتسليح والطبقات — وسيقوم الذكاء الاصطناعي بتوليد الكود الكامل."
                    : "Describe the engineering element you want to draw in detail — dimensions, reinforcement, layers — and AI will generate the complete code."
                  }
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginTop: 20 }}>
                  {QUICK_PROMPTS.slice(0, 5).map((qp, i) => (
                    <button
                      key={i}
                      onClick={() => setPrompt(lang === "ar" ? qp.ar : qp.en)}
                      style={{ fontSize: 12, padding: "6px 12px", borderRadius: 8, background: "rgba(201,162,39,0.07)", border: "1px solid rgba(201,162,39,0.2)", color: "hsl(var(--muted-foreground))", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                    >
                      <ChevronRight style={{ width: 12, height: 12, color: "hsl(var(--primary))" }} />
                      {(lang === "ar" ? qp.ar : qp.en).slice(0, 45)}...
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {generating && !result && (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
                <div style={{ width: 56, height: 56, borderRadius: "50%", background: `${currentScriptType.color}10`, border: `1px solid ${currentScriptType.color}25`, display: "flex", alignItems: "center", justifyContent: "center", animation: "pulse 1.5s infinite" }}>
                  <Code2 style={{ width: 24, height: 24, color: currentScriptType.color }} />
                </div>
                <div style={{ textAlign: "center" }}>
                  <p style={{ fontSize: 14, fontWeight: 600, color: "hsl(var(--foreground))", marginBottom: 6 }}>
                    {lang === "ar" ? "جارٍ توليد السكريبت..." : "Generating script..."}
                  </p>
                  <p style={{ fontSize: 12, color: "hsl(var(--muted-foreground))" }}>
                    {lang === "ar" ? "المحرك الهندسي يحلل الطلب ويكتب الكود" : "Engineering engine analyzing request and writing code"}
                  </p>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  {["تحليل الطلب", "توليد الكود", "مراجعة البنية"].map((step, i) => (
                    <span key={i} style={{ fontSize: 11, padding: "3px 10px", borderRadius: 6, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(var(--muted-foreground))", animation: `pulse 1.5s ${i * 0.3}s infinite` }}>
                      {lang === "ar" ? step : ["Parsing request", "Generating code", "Validating structure"][i]}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <AnimatePresence>
              {result && (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                  style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}
                >
                  {/* Result tabs */}
                  <div style={{ display: "flex", gap: 4, padding: "8px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)", alignItems: "center" }}>
                    {(["code", "explanation", "commands"] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        style={{
                          fontSize: 12, fontWeight: 600, padding: "5px 12px", borderRadius: 8,
                          background: activeTab === tab ? "rgba(201,162,39,0.1)" : "transparent",
                          border: activeTab === tab ? "1px solid rgba(201,162,39,0.3)" : "1px solid transparent",
                          color: activeTab === tab ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                          cursor: "pointer", transition: "all 0.15s",
                        }}
                      >
                        {tab === "code" ? (lang === "ar" ? "الكود" : "Code")
                          : tab === "explanation" ? (lang === "ar" ? "الشرح" : "Explanation")
                          : (lang === "ar" ? "الأوامر" : "Commands")}
                      </button>
                    ))}
                    <div style={{ marginInlineStart: "auto", display: "flex", gap: 6 }}>
                      <button onClick={copyCode} className="btn btn-ghost btn-sm" style={{ gap: 6 }}>
                        {copied ? <Check style={{ width: 13, height: 13, color: "#22c55e" }} /> : <Copy style={{ width: 13, height: 13 }} />}
                        {copied ? (lang === "ar" ? "تم" : "Copied") : (lang === "ar" ? "نسخ" : "Copy")}
                      </button>
                      <button onClick={downloadScript} className="btn btn-primary btn-sm" style={{ gap: 6 }}>
                        <Download style={{ width: 13, height: 13 }} />
                        {result.filename}
                      </button>
                    </div>
                  </div>

                  {/* Code view */}
                  <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
                    {activeTab === "code" && (
                      <div style={{ background: "#0d1117", borderRadius: 12, border: "1px solid rgba(255,255,255,0.08)", overflow: "hidden" }}>
                        <div style={{ padding: "8px 14px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 8 }}>
                          <div style={{ display: "flex", gap: 6 }}>
                            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ef4444" }} />
                            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#f59e0b" }} />
                            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#22c55e" }} />
                          </div>
                          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", fontFamily: "monospace" }}>{result.filename}</span>
                          <span style={{ fontSize: 10, marginInlineStart: "auto", padding: "2px 6px", borderRadius: 4, background: `${currentScriptType.color}18`, border: `1px solid ${currentScriptType.color}30`, color: currentScriptType.color, fontWeight: 700, fontFamily: "monospace" }}>
                            {currentScriptType.name.toUpperCase()}
                          </span>
                        </div>
                        <div style={{ padding: "16px 16px", overflowX: "auto" }}>
                          <SyntaxHighlight code={result.code} lang={scriptType} />
                        </div>
                      </div>
                    )}

                    {activeTab === "explanation" && (
                      <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.07)", padding: 20 }}>
                        <h3 style={{ fontSize: 14, fontWeight: 700, color: "hsl(var(--foreground))", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
                          <Code2 style={{ width: 16, height: 16, color: "hsl(var(--primary))" }} />
                          {lang === "ar" ? "شرح السكريبت" : "Script Explanation"}
                        </h3>
                        <p style={{ fontSize: 13, color: "hsl(var(--muted-foreground))", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
                          {result.explanation}
                        </p>
                      </div>
                    )}

                    {activeTab === "commands" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {result.commands.length > 0 && (
                          <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.07)", padding: 16 }}>
                            <h3 style={{ fontSize: 12, fontWeight: 700, color: "hsl(var(--primary))", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                              {lang === "ar" ? "الأوامر المستخدمة" : "Commands Used"}
                            </h3>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                              {result.commands.map((cmd, i) => (
                                <span key={i} style={{ fontFamily: "monospace", fontSize: 12, padding: "3px 8px", borderRadius: 6, background: "rgba(201,162,39,0.08)", border: "1px solid rgba(201,162,39,0.25)", color: "hsl(var(--primary))" }}>
                                  {cmd}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {result.layers.length > 0 && (
                          <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.07)", padding: 16 }}>
                            <h3 style={{ fontSize: 12, fontWeight: 700, color: "hsl(var(--primary))", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                              {lang === "ar" ? "Layers المستخدمة" : "Layers Used"}
                            </h3>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                              {result.layers.map((layer, i) => (
                                <span key={i} style={{ fontFamily: "monospace", fontSize: 12, padding: "3px 8px", borderRadius: 6, background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.25)", color: "#93c5fd" }}>
                                  {layer}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.07)", padding: 16 }}>
                          <h3 style={{ fontSize: 12, fontWeight: 700, color: "hsl(var(--primary))", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                            {lang === "ar" ? "طريقة التشغيل" : "How to Run"}
                          </h3>
                          <ol style={{ fontSize: 13, color: "hsl(var(--muted-foreground))", lineHeight: 1.8, paddingInlineStart: 18 }}>
                            {scriptType === "autolisp" && (<>
                              <li>{lang === "ar" ? `احفظ الملف باسم ${result.filename}` : `Save the file as ${result.filename}`}</li>
                              <li>{lang === "ar" ? "في AutoCAD اكتب: APPLOAD ثم اختر الملف" : "In AutoCAD type: APPLOAD then select the file"}</li>
                              <li>{lang === "ar" ? "اكتب اسم الأمر في Command Line" : "Type the command name in Command Line"}</li>
                            </>)}
                            {scriptType === "script" && (<>
                              <li>{lang === "ar" ? `احفظ الملف باسم ${result.filename}` : `Save the file as ${result.filename}`}</li>
                              <li>{lang === "ar" ? "في AutoCAD اكتب: SCRIPT ثم اختر الملف" : "In AutoCAD type: SCRIPT then select the file"}</li>
                            </>)}
                            {scriptType === "vba" && (<>
                              <li>{lang === "ar" ? "في AutoCAD اكتب: VBALOAD" : "In AutoCAD type: VBALOAD"}</li>
                              <li>{lang === "ar" ? "اختر الملف أو انسخ الكود في VBA Editor" : "Select file or paste code in VBA Editor"}</li>
                              <li>{lang === "ar" ? "شغّل الـ Macro" : "Run the Macro"}</li>
                            </>)}
                            {(scriptType === "python" || scriptType === "revit-api") && (<>
                              <li>{lang === "ar" ? "ثبّت المكتبات المطلوبة" : "Install required libraries"}</li>
                              <li>{lang === "ar" ? "شغّل الملف من Terminal أو IDE" : "Run from Terminal or IDE"}</li>
                            </>)}
                          </ol>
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
