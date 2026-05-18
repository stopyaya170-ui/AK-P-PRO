import { AppLayout } from "@/components/layout/AppLayout";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calculator, ChevronRight, Bot, User, Loader2, Send, Plus,
  BookOpen, AlertCircle, CheckCircle2, BarChart3, Download,
  Layers, Box, Grid3x3, ArrowUp, TrendingUp, RotateCcw,
  FileText, Zap, Copy, Check,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";

type Module =
  | "beam" | "slab-solid" | "slab-hollow" | "slab-flat"
  | "column" | "footing-isolated" | "footing-combined"
  | "stair" | "ramp" | "wall" | "retaining" | "opening" | "shear-wall";

interface ModuleDef {
  id: Module;
  nameAr: string;
  nameEn: string;
  icon: React.ElementType;
  color: string;
  params: ParamDef[];
}

interface ParamDef {
  id: string;
  labelAr: string;
  labelEn: string;
  unit: string;
  type: "number" | "select";
  options?: { value: string; labelAr: string; labelEn: string }[];
  defaultValue: string;
}

interface Msg {
  role: "user" | "assistant";
  content: string;
}

const MODULES: ModuleDef[] = [
  {
    id: "beam",
    nameAr: "الكمرة",
    nameEn: "Beam",
    icon: Box,
    color: "#C9A227",
    params: [
      { id: "width",    labelAr: "العرض (b)",    labelEn: "Width (b)",    unit: "cm",  type: "number", defaultValue: "25" },
      { id: "depth",    labelAr: "العمق (h)",    labelEn: "Depth (h)",    unit: "cm",  type: "number", defaultValue: "60" },
      { id: "span",     labelAr: "البحر",        labelEn: "Span",         unit: "m",   type: "number", defaultValue: "5"  },
      { id: "load",     labelAr: "الحمل الكلي",  labelEn: "Total Load",   unit: "t/m", type: "number", defaultValue: "3"  },
      { id: "fck",      labelAr: "مقاومة الخرسانة", labelEn: "Concrete fck", unit: "MPa", type: "select", defaultValue: "25",
        options: [
          { value: "20", labelAr: "C20 (250 kgf/cm²)", labelEn: "C20 (250 kgf/cm²)" },
          { value: "25", labelAr: "C25 (300 kgf/cm²)", labelEn: "C25 (300 kgf/cm²)" },
          { value: "30", labelAr: "C30 (350 kgf/cm²)", labelEn: "C30 (350 kgf/cm²)" },
          { value: "35", labelAr: "C35 (400 kgf/cm²)", labelEn: "C35 (400 kgf/cm²)" },
        ]
      },
      { id: "fy",       labelAr: "مقاومة الحديد", labelEn: "Steel fy",     unit: "MPa", type: "select", defaultValue: "360",
        options: [
          { value: "240", labelAr: "240 (بارد)", labelEn: "240 (Mild)" },
          { value: "360", labelAr: "360 (High yield)", labelEn: "360 (High yield)" },
          { value: "400", labelAr: "400", labelEn: "400" },
          { value: "420", labelAr: "420", labelEn: "420" },
        ]
      },
      { id: "cover",    labelAr: "الغطاء الخرساني", labelEn: "Concrete Cover", unit: "cm", type: "number", defaultValue: "4" },
      { id: "code",     labelAr: "الكود", labelEn: "Code", unit: "", type: "select", defaultValue: "ECP",
        options: [
          { value: "ECP",      labelAr: "الكود المصري",  labelEn: "Egyptian Code (ECP)" },
          { value: "ACI",      labelAr: "ACI 318",       labelEn: "ACI 318" },
          { value: "Eurocode", labelAr: "Eurocode 2",    labelEn: "Eurocode 2" },
        ]
      },
    ],
  },
  {
    id: "slab-solid",
    nameAr: "بلاطة مصمتة",
    nameEn: "Solid Slab",
    icon: Layers,
    color: "#3b82f6",
    params: [
      { id: "thickness", labelAr: "السماكة", labelEn: "Thickness", unit: "cm", type: "number", defaultValue: "15" },
      { id: "span_x",    labelAr: "البحر Lx", labelEn: "Span Lx",   unit: "m",  type: "number", defaultValue: "4"  },
      { id: "span_y",    labelAr: "البحر Ly", labelEn: "Span Ly",   unit: "m",  type: "number", defaultValue: "5"  },
      { id: "live_load", labelAr: "الحمل الحي", labelEn: "Live Load", unit: "t/m²", type: "number", defaultValue: "0.3" },
      { id: "fck",       labelAr: "مقاومة الخرسانة", labelEn: "Concrete fck", unit: "MPa", type: "select", defaultValue: "25",
        options: [
          { value: "20", labelAr: "C20", labelEn: "C20" },
          { value: "25", labelAr: "C25", labelEn: "C25" },
          { value: "30", labelAr: "C30", labelEn: "C30" },
        ]
      },
      { id: "code",      labelAr: "الكود", labelEn: "Code", unit: "", type: "select", defaultValue: "ECP",
        options: [
          { value: "ECP", labelAr: "الكود المصري", labelEn: "ECP" },
          { value: "ACI", labelAr: "ACI 318",      labelEn: "ACI 318" },
        ]
      },
    ],
  },
  {
    id: "slab-hollow",
    nameAr: "بلاطة هولو بلوك",
    nameEn: "Hollow Block Slab",
    icon: Grid3x3,
    color: "#8b5cf6",
    params: [
      { id: "thickness",    labelAr: "السماكة الكلية", labelEn: "Total thickness", unit: "cm", type: "select", defaultValue: "25",
        options: [
          { value: "20", labelAr: "20 سم (16+4)", labelEn: "20cm (16+4)" },
          { value: "25", labelAr: "25 سم (20+5)", labelEn: "25cm (20+5)" },
          { value: "27", labelAr: "27 سم (22+5)", labelEn: "27cm (22+5)" },
          { value: "30", labelAr: "30 سم (25+5)", labelEn: "30cm (25+5)" },
        ]
      },
      { id: "rib_width",    labelAr: "عرض العصب",     labelEn: "Rib width",  unit: "cm", type: "number", defaultValue: "12" },
      { id: "span",         labelAr: "البحر",          labelEn: "Span",       unit: "m",  type: "number", defaultValue: "5"  },
      { id: "live_load",    labelAr: "الحمل الحي",     labelEn: "Live Load",  unit: "t/m²", type: "number", defaultValue: "0.3" },
      { id: "block_weight", labelAr: "وزن البلوكة",    labelEn: "Block weight", unit: "kg", type: "number", defaultValue: "15" },
      { id: "code",         labelAr: "الكود",          labelEn: "Code", unit: "", type: "select", defaultValue: "ECP",
        options: [
          { value: "ECP", labelAr: "الكود المصري", labelEn: "ECP" },
          { value: "ACI", labelAr: "ACI 318",      labelEn: "ACI 318" },
        ]
      },
    ],
  },
  {
    id: "slab-flat",
    nameAr: "بلاطة مسطحة",
    nameEn: "Flat Slab",
    icon: Layers,
    color: "#06b6d4",
    params: [
      { id: "thickness",  labelAr: "السماكة",   labelEn: "Thickness",  unit: "cm",   type: "number", defaultValue: "22" },
      { id: "span_x",     labelAr: "البحر Lx",  labelEn: "Span Lx",    unit: "m",    type: "number", defaultValue: "5"  },
      { id: "span_y",     labelAr: "البحر Ly",  labelEn: "Span Ly",    unit: "m",    type: "number", defaultValue: "6"  },
      { id: "col_width",  labelAr: "عرض العمود", labelEn: "Col width",  unit: "cm",   type: "number", defaultValue: "40" },
      { id: "live_load",  labelAr: "الحمل الحي", labelEn: "Live Load",  unit: "t/m²", type: "number", defaultValue: "0.4" },
      { id: "drop_panel", labelAr: "Drop Panel", labelEn: "Drop Panel", unit: "",     type: "select", defaultValue: "yes",
        options: [
          { value: "yes", labelAr: "نعم", labelEn: "Yes" },
          { value: "no",  labelAr: "لا",  labelEn: "No"  },
        ]
      },
    ],
  },
  {
    id: "column",
    nameAr: "العمود",
    nameEn: "Column",
    icon: ArrowUp,
    color: "#22c55e",
    params: [
      { id: "width",   labelAr: "العرض (b)", labelEn: "Width (b)",  unit: "cm", type: "number", defaultValue: "30" },
      { id: "depth",   labelAr: "العمق (h)", labelEn: "Depth (h)",  unit: "cm", type: "number", defaultValue: "50" },
      { id: "height",  labelAr: "الارتفاع",  labelEn: "Height",     unit: "m",  type: "number", defaultValue: "3"  },
      { id: "Pu",      labelAr: "الحمل المحوري Pu", labelEn: "Axial Load Pu", unit: "ton", type: "number", defaultValue: "200" },
      { id: "fck",     labelAr: "مقاومة الخرسانة", labelEn: "Concrete fck", unit: "MPa", type: "select", defaultValue: "25",
        options: [
          { value: "20", labelAr: "C20", labelEn: "C20" },
          { value: "25", labelAr: "C25", labelEn: "C25" },
          { value: "30", labelAr: "C30", labelEn: "C30" },
          { value: "35", labelAr: "C35", labelEn: "C35" },
        ]
      },
      { id: "code",    labelAr: "الكود", labelEn: "Code", unit: "", type: "select", defaultValue: "ECP",
        options: [
          { value: "ECP", labelAr: "الكود المصري", labelEn: "ECP" },
          { value: "ACI", labelAr: "ACI 318",      labelEn: "ACI 318" },
        ]
      },
    ],
  },
  {
    id: "footing-isolated",
    nameAr: "قاعدة منفردة",
    nameEn: "Isolated Footing",
    icon: Box,
    color: "#f59e0b",
    params: [
      { id: "Pu",          labelAr: "الحمل المحوري Pu",  labelEn: "Axial Load Pu", unit: "ton",    type: "number", defaultValue: "150" },
      { id: "soil_bearing", labelAr: "قدرة الأرض",        labelEn: "Soil Bearing",  unit: "t/m²",  type: "number", defaultValue: "10"  },
      { id: "col_size",    labelAr: "أبعاد العمود",       labelEn: "Column size",   unit: "cm×cm", type: "select", defaultValue: "30x50",
        options: [
          { value: "25x25", labelAr: "25×25", labelEn: "25×25" },
          { value: "30x30", labelAr: "30×30", labelEn: "30×30" },
          { value: "30x50", labelAr: "30×50", labelEn: "30×50" },
          { value: "40x40", labelAr: "40×40", labelEn: "40×40" },
          { value: "40x60", labelAr: "40×60", labelEn: "40×60" },
          { value: "50x50", labelAr: "50×50", labelEn: "50×50" },
        ]
      },
      { id: "depth",       labelAr: "عمق الحفر",         labelEn: "Depth of Footing", unit: "m", type: "number", defaultValue: "1.5" },
      { id: "fck",         labelAr: "مقاومة الخرسانة",   labelEn: "Concrete fck", unit: "MPa", type: "select", defaultValue: "25",
        options: [
          { value: "20", labelAr: "C20", labelEn: "C20" },
          { value: "25", labelAr: "C25", labelEn: "C25" },
          { value: "30", labelAr: "C30", labelEn: "C30" },
        ]
      },
    ],
  },
  {
    id: "stair",
    nameAr: "السلم",
    nameEn: "Staircase",
    icon: TrendingUp,
    color: "#ec4899",
    params: [
      { id: "tread",   labelAr: "النائمة", labelEn: "Tread",  unit: "cm", type: "number", defaultValue: "30" },
      { id: "riser",   labelAr: "القائمة", labelEn: "Riser",  unit: "cm", type: "number", defaultValue: "17" },
      { id: "span",    labelAr: "البحر",   labelEn: "Span",   unit: "m",  type: "number", defaultValue: "3"  },
      { id: "width",   labelAr: "العرض",   labelEn: "Width",  unit: "m",  type: "number", defaultValue: "1.2" },
      { id: "n_steps", labelAr: "عدد الدرجات", labelEn: "No. Steps", unit: "", type: "number", defaultValue: "18" },
      { id: "live",    labelAr: "الحمل الحي", labelEn: "Live Load", unit: "t/m²", type: "number", defaultValue: "0.4" },
    ],
  },
  {
    id: "wall",
    nameAr: "الحائط الحامل",
    nameEn: "Load Bearing Wall",
    icon: Grid3x3,
    color: "#64748b",
    params: [
      { id: "thickness", labelAr: "السماكة",   labelEn: "Thickness", unit: "cm", type: "number", defaultValue: "25" },
      { id: "height",    labelAr: "الارتفاع",  labelEn: "Height",    unit: "m",  type: "number", defaultValue: "3"  },
      { id: "length",    labelAr: "الطول",     labelEn: "Length",    unit: "m",  type: "number", defaultValue: "5"  },
      { id: "load",      labelAr: "الحمل",     labelEn: "Load",      unit: "t/m",type: "number", defaultValue: "10" },
    ],
  },
  {
    id: "retaining",
    nameAr: "الحائط الاستنادي",
    nameEn: "Retaining Wall",
    icon: Grid3x3,
    color: "#84cc16",
    params: [
      { id: "height",    labelAr: "ارتفاع الحائط",   labelEn: "Wall Height",     unit: "m",    type: "number", defaultValue: "4"   },
      { id: "soil_unit", labelAr: "الوزن الوحدوي للتربة", labelEn: "Soil Unit Weight", unit: "t/m³", type: "number", defaultValue: "1.8" },
      { id: "phi",       labelAr: "زاوية الاحتكاك",  labelEn: "Friction Angle",  unit: "°",    type: "number", defaultValue: "30"  },
      { id: "surcharge", labelAr: "الحمل الإضافي",   labelEn: "Surcharge",       unit: "t/m²", type: "number", defaultValue: "1.0" },
    ],
  },
  {
    id: "shear-wall",
    nameAr: "حائط القص",
    nameEn: "Shear Wall",
    icon: Grid3x3,
    color: "#f97316",
    params: [
      { id: "thickness", labelAr: "السماكة",  labelEn: "Thickness", unit: "cm",  type: "number", defaultValue: "25" },
      { id: "height",    labelAr: "الارتفاع", labelEn: "Height",    unit: "m",   type: "number", defaultValue: "3"  },
      { id: "length",    labelAr: "الطول",    labelEn: "Length",    unit: "m",   type: "number", defaultValue: "4"  },
      { id: "Vu",        labelAr: "قوة القص", labelEn: "Shear Vu",  unit: "ton", type: "number", defaultValue: "50" },
      { id: "Pu",        labelAr: "الحمل المحوري", labelEn: "Axial Load", unit: "ton", type: "number", defaultValue: "100" },
    ],
  },
];

export default function Structural() {
  const { lang, isRTL } = useI18n();
  const [activeModule, setActiveModule] = useState<Module>("beam");
  const [params, setParams] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [streamContent, setStreamContent] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const module = MODULES.find(m => m.id === activeModule)!;

  useEffect(() => {
    const defaults: Record<string, string> = {};
    module.params.forEach(p => { defaults[p.id] = p.defaultValue; });
    setParams(defaults);
    setMessages([]);
  }, [activeModule]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamContent]);

  const buildEngineeringContext = () => {
    const paramStr = module.params
      .map(p => {
        const label = lang === "ar" ? p.labelAr : p.labelEn;
        const val = params[p.id] ?? p.defaultValue;
        return `- ${label}: ${val}${p.unit ? " " + p.unit : ""}`;
      })
      .join("\n");

    const code = params["code"] ?? "ECP";
    const modName = lang === "ar" ? module.nameAr : module.nameEn;

    return `You are a senior structural engineer specializing in reinforced concrete design according to ${code}.
You have deep knowledge of the Egyptian Code (ECP 203), ACI 318, and Eurocode 2.

The user is designing a ${modName} with these parameters:
${paramStr}

Please provide:
1. Complete structural analysis (moments, shears, reactions)
2. Required reinforcement (main bars + stirrups/links)
3. Bar scheduling (diameter, spacing, quantity, length)
4. Code compliance checks
5. Warnings if any parameter is outside safe limits
6. Practical construction notes

Format your response clearly with sections. Use engineering notation. Be precise with calculations.
If the user provides an input prompt, incorporate it into your analysis.`;
  };

  const sendMessage = async (userText?: string) => {
    const text = userText ?? input;
    if (!text.trim() && messages.length === 0 && !userText) return;
    if (loading) return;

    const userMsg = text.trim() || (lang === "ar"
      ? `صمم ${module.nameAr} بالمعطيات المدخلة وأعطني التسليح الكامل والحسابات`
      : `Design the ${module.nameEn} with the entered parameters and give me complete reinforcement and calculations`
    );

    setMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setInput("");
    setLoading(true);
    setStreamContent("");

    const sysPrompt = buildEngineeringContext();
    const history = messages.map(m => `${m.role === "user" ? "User" : "Engineer"}: ${m.content}`).join("\n");
    const fullPrompt = messages.length === 0
      ? `${sysPrompt}\n\nUser: ${userMsg}`
      : `${sysPrompt}\n\nConversation so far:\n${history}\n\nUser: ${userMsg}`;

    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const convRes = await fetch(`${base}/api/openai/conversations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: `Structural: ${module.nameEn}` }),
      });
      const conv = await convRes.json() as { id: number };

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
            if (d.content) { full += d.content; setStreamContent(full); }
          } catch {}
        }
      }

      setMessages(prev => [...prev, { role: "assistant", content: full }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: lang === "ar" ? "حدث خطأ. حاول مرة أخرى." : "An error occurred. Please try again." }]);
    } finally {
      setLoading(false);
      setStreamContent("");
    }
  };

  const copyLastResponse = () => {
    const last = messages.filter(m => m.role === "assistant").at(-1);
    if (!last) return;
    navigator.clipboard.writeText(last.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadReport = () => {
    const content = messages.map(m => `${m.role === "user" ? ">>> INPUT" : "--- STRUCTURAL ENGINEER"}\n${m.content}`).join("\n\n");
    const header = `AK P-PRO™ — Structural Engineering Report
Module: ${lang === "ar" ? module.nameAr : module.nameEn}
Parameters: ${module.params.map(p => `${p.labelEn}: ${params[p.id] ?? p.defaultValue}${p.unit}`).join(", ")}
Generated: ${new Date().toLocaleDateString()}
${"=".repeat(60)}\n\n`;
    const blob = new Blob([header + content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `structural-report-${module.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppLayout>
      <div style={{ display: "flex", height: "calc(100vh - var(--navbar-h))", overflow: "hidden" }}>

        {/* ── Left: Module selector ───────────────── */}
        <motion.aside
          initial={{ x: isRTL ? 16 : -16, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="glass-panel"
          style={{ width: 200, flexShrink: 0, display: "flex", flexDirection: "column", borderInlineEnd: "1px solid rgba(255,255,255,0.06)", overflowY: "auto", padding: "12px 10px" }}
        >
          <p className="ds-caption" style={{ color: "hsl(var(--primary))", marginBottom: 10, paddingInline: 4, letterSpacing: "0.08em" }}>
            {lang === "ar" ? "وحدات الإنشائي" : "STRUCTURAL MODULES"}
          </p>
          {MODULES.map(mod => (
            <button
              key={mod.id}
              onClick={() => setActiveModule(mod.id)}
              style={{
                display: "flex", alignItems: "center", gap: 10, padding: "9px 10px",
                borderRadius: 10, cursor: "pointer", textAlign: "start", border: "none",
                background: activeModule === mod.id ? `${mod.color}15` : "transparent",
                outline: activeModule === mod.id ? `1px solid ${mod.color}40` : "1px solid transparent",
                transition: "all 0.15s", marginBottom: 2,
              }}
            >
              <mod.icon style={{ width: 15, height: 15, color: activeModule === mod.id ? mod.color : "hsl(var(--muted-foreground))", flexShrink: 0 }} />
              <span style={{ fontSize: 12.5, fontWeight: 600, color: activeModule === mod.id ? mod.color : "hsl(var(--muted-foreground))" }}>
                {lang === "ar" ? mod.nameAr : mod.nameEn}
              </span>
            </button>
          ))}
        </motion.aside>

        {/* ── Center: Chat area ────────────────────── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* Module header */}
          <div className="glass-panel" style={{ padding: "12px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: `${module.color}15`, border: `1px solid ${module.color}35`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <module.icon style={{ width: 18, height: 18, color: module.color }} />
            </div>
            <div>
              <h1 style={{ fontSize: 15, fontWeight: 700, color: "hsl(var(--foreground))" }}>
                {lang === "ar" ? `تصميم ${module.nameAr}` : `${module.nameEn} Design`}
              </h1>
              <p style={{ fontSize: 12, color: "hsl(var(--muted-foreground))" }}>
                {lang === "ar" ? "محرك الحسابات الإنشائية بالذكاء الاصطناعي" : "AI-Powered Structural Calculation Engine"}
              </p>
            </div>
            {messages.length > 0 && (
              <div style={{ marginInlineStart: "auto", display: "flex", gap: 6 }}>
                <button onClick={copyLastResponse} className="btn btn-ghost btn-sm" style={{ gap: 6 }}>
                  {copied ? <Check style={{ width: 13, height: 13, color: "#22c55e" }} /> : <Copy style={{ width: 13, height: 13 }} />}
                  {lang === "ar" ? "نسخ" : "Copy"}
                </button>
                <button onClick={downloadReport} className="btn btn-ghost btn-sm" style={{ gap: 6 }}>
                  <Download style={{ width: 13, height: 13 }} />
                  {lang === "ar" ? "تقرير" : "Report"}
                </button>
                <button onClick={() => { setMessages([]); setInput(""); }} className="btn btn-ghost btn-sm" style={{ gap: 6 }}>
                  <RotateCcw style={{ width: 13, height: 13 }} />
                </button>
              </div>
            )}
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
            {messages.length === 0 && !loading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: "center", maxWidth: 480, margin: "60px auto 0" }}>
                <div style={{ width: 64, height: 64, borderRadius: "50%", background: `${module.color}12`, border: `1px solid ${module.color}30`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
                  <Calculator style={{ width: 28, height: 28, color: module.color }} />
                </div>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: "hsl(var(--foreground))", marginBottom: 10 }}>
                  {lang === "ar" ? `محرك تصميم ${module.nameAr}` : `${module.nameEn} Design Engine`}
                </h2>
                <p style={{ fontSize: 13, color: "hsl(var(--muted-foreground))", lineHeight: 1.7, marginBottom: 24 }}>
                  {lang === "ar"
                    ? "عدّل المعاملات في الجانب الأيمن ثم اضغط 'احسب' لبدء التصميم الهندسي الكامل مع التسليح والمراجعة على الكود."
                    : "Adjust parameters on the right, then press 'Calculate' to start the full structural design with reinforcement and code compliance check."
                  }
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                  {[
                    lang === "ar" ? "احسب التسليح الكامل" : "Calculate full reinforcement",
                    lang === "ar" ? "راجع على الكود المصري" : "Check ECP code compliance",
                    lang === "ar" ? "أعطني جدول الحديد" : "Generate bar bending schedule",
                    lang === "ar" ? "احسب كميات الخرسانة" : "Calculate concrete quantities",
                  ].map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => sendMessage(prompt)}
                      style={{ fontSize: 12, padding: "6px 12px", borderRadius: 8, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(var(--muted-foreground))", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                    >
                      <ChevronRight style={{ width: 12, height: 12, color: module.color }} />
                      {prompt}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            <AnimatePresence initial={false}>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  style={{ display: "flex", gap: 12, marginBottom: 16, justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}
                >
                  {msg.role === "assistant" && (
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: `${module.color}12`, border: `1px solid ${module.color}30`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Calculator style={{ width: 14, height: 14, color: module.color }} />
                    </div>
                  )}
                  <div
                    style={{
                      maxWidth: "80%", padding: "12px 16px",
                      borderRadius: msg.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                      background: msg.role === "user" ? "rgba(201,162,39,0.08)" : "rgba(255,255,255,0.04)",
                      border: msg.role === "user" ? "1px solid rgba(201,162,39,0.2)" : "1px solid rgba(255,255,255,0.06)",
                      fontSize: 13, lineHeight: 1.7, color: "hsl(var(--foreground))",
                      whiteSpace: "pre-wrap", fontFamily: msg.role === "assistant" ? "monospace, sans-serif" : "inherit",
                    }}
                  >
                    {msg.content}
                  </div>
                  {msg.role === "user" && (
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <User style={{ width: 14, height: 14, color: "hsl(var(--muted-foreground))" }} />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {loading && streamContent && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: `${module.color}12`, border: `1px solid ${module.color}30`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, animation: "pulse 1s infinite" }}>
                  <Calculator style={{ width: 14, height: 14, color: module.color }} />
                </div>
                <div style={{ maxWidth: "80%", padding: "12px 16px", borderRadius: "16px 16px 16px 4px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", fontSize: 13, lineHeight: 1.7, whiteSpace: "pre-wrap", fontFamily: "monospace, sans-serif" }}>
                  {streamContent}
                  <span style={{ display: "inline-block", width: 6, height: 14, background: `${module.color}80`, marginInlineStart: 2, borderRadius: 2, animation: "pulse 0.8s infinite" }} />
                </div>
              </motion.div>
            )}

            {loading && !streamContent && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: `${module.color}12`, border: `1px solid ${module.color}30`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Loader2 style={{ width: 14, height: 14, color: module.color, animation: "spin 1s linear infinite" }} />
                </div>
                <div style={{ padding: "12px 16px", borderRadius: "16px 16px 16px 4px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", display: "flex", gap: 5, alignItems: "center" }}>
                  {[0, 1, 2].map(j => (
                    <div key={j} style={{ width: 7, height: 7, borderRadius: "50%", background: `${module.color}80`, animation: `bounce 1s ${j * 0.12}s infinite` }} />
                  ))}
                </div>
              </motion.div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input bar */}
          <div className="glass-panel" style={{ padding: "12px 20px", borderTop: "1px solid rgba(255,255,255,0.06)", flexShrink: 0 }}>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => sendMessage()}
                disabled={loading}
                className="btn btn-primary btn-sm"
                style={{ gap: 6, background: module.color, borderColor: module.color, flexShrink: 0 }}
              >
                {loading
                  ? <Loader2 style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }} />
                  : <Calculator style={{ width: 14, height: 14 }} />
                }
                {lang === "ar" ? "احسب" : "Calculate"}
              </button>
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder={lang === "ar"
                  ? "اسأل عن التسليح، الحسابات، مراجعة الكود، جدول الحديد..."
                  : "Ask about reinforcement, calculations, code check, bar schedule..."
                }
                className="ds-textarea"
                rows={1}
                style={{ flex: 1, minHeight: 40, maxHeight: 100 }}
              />
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                className="btn btn-primary btn-sm"
                style={{ flexShrink: 0, width: 40, height: 40, padding: 0, justifyContent: "center", background: module.color, borderColor: module.color }}
              >
                <Send style={{ width: 15, height: 15, transform: isRTL ? "rotate(180deg)" : undefined }} />
              </button>
            </div>
          </div>
        </div>

        {/* ── Right: Parameters panel ─────────────── */}
        <motion.aside
          initial={{ x: isRTL ? -16 : 16, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="glass-panel"
          style={{ width: 240, flexShrink: 0, display: "flex", flexDirection: "column", borderInlineStart: "1px solid rgba(255,255,255,0.06)", overflowY: "auto" }}
        >
          <div style={{ padding: "14px 14px 10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <BookOpen style={{ width: 14, height: 14, color: module.color }} />
              <p style={{ fontSize: 11, fontWeight: 700, color: module.color, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                {lang === "ar" ? "المعاملات" : "PARAMETERS"}
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {module.params.map(param => (
                <div key={param.id}>
                  <label style={{ fontSize: 11, fontWeight: 600, color: "hsl(var(--muted-foreground))", display: "block", marginBottom: 4 }}>
                    {lang === "ar" ? param.labelAr : param.labelEn}
                    {param.unit && <span style={{ color: module.color, marginInlineStart: 4 }}>{param.unit}</span>}
                  </label>
                  {param.type === "select" ? (
                    <select
                      value={params[param.id] ?? param.defaultValue}
                      onChange={e => setParams(p => ({ ...p, [param.id]: e.target.value }))}
                      style={{
                        width: "100%", height: 34, padding: "0 8px", borderRadius: 8,
                        background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
                        color: "hsl(var(--foreground))", fontSize: 12, cursor: "pointer",
                      }}
                    >
                      {param.options?.map(opt => (
                        <option key={opt.value} value={opt.value} style={{ background: "#1a1a2e" }}>
                          {lang === "ar" ? opt.labelAr : opt.labelEn}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="number"
                      value={params[param.id] ?? param.defaultValue}
                      onChange={e => setParams(p => ({ ...p, [param.id]: e.target.value }))}
                      style={{
                        width: "100%", height: 34, padding: "0 10px", borderRadius: 8,
                        background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
                        color: "hsl(var(--foreground))", fontSize: 13, fontFamily: "monospace",
                        outline: "none",
                      }}
                    />
                  )}
                </div>
              ))}
            </div>

            <button
              onClick={() => sendMessage()}
              disabled={loading}
              className="btn btn-primary btn-md"
              style={{ width: "100%", marginTop: 16, gap: 8, background: module.color, borderColor: module.color }}
            >
              {loading
                ? <><Loader2 style={{ width: 13, height: 13, animation: "spin 1s linear infinite" }} /> {lang === "ar" ? "يحسب..." : "Calculating..."}</>
                : <><Calculator style={{ width: 13, height: 13 }} /> {lang === "ar" ? "احسب الآن" : "Calculate Now"}</>
              }
            </button>
          </div>

          <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "4px 0" }} />

          <div style={{ padding: "10px 14px" }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
              {lang === "ar" ? "المراجع" : "REFERENCES"}
            </p>
            {[
              { code: "ECP 203", nameAr: "الكود المصري", nameEn: "Egyptian Code" },
              { code: "ACI 318", nameAr: "المعيار الأمريكي", nameEn: "American Standard" },
              { code: "EC2",     nameAr: "الكود الأوروبي", nameEn: "Eurocode 2" },
            ].map(ref => (
              <div key={ref.code} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0" }}>
                <CheckCircle2 style={{ width: 12, height: 12, color: "#22c55e", flexShrink: 0 }} />
                <span style={{ fontSize: 12, color: "hsl(var(--muted-foreground))" }}>
                  <strong style={{ color: "hsl(var(--foreground))" }}>{ref.code}</strong> — {lang === "ar" ? ref.nameAr : ref.nameEn}
                </span>
              </div>
            ))}
          </div>

          <div style={{ padding: "0 14px 16px", marginTop: 8 }}>
            <div style={{
              padding: "12px 14px",
              borderRadius: 12,
              background: "rgba(239,68,68,0.08)",
              border: "1px solid rgba(239,68,68,0.28)",
              boxShadow: "0 2px 12px rgba(239,68,68,0.08)",
            }}>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                  background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.25)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <AlertCircle style={{ width: 14, height: 14, color: "#f87171" }} />
                </div>
                <div>
                  <p style={{ fontSize: 11, fontWeight: 700, color: "#f87171", marginBottom: 4, letterSpacing: "0.04em", textTransform: "uppercase" }}>
                    {lang === "ar" ? "تنبيه هام" : "Important Notice"}
                  </p>
                  <p style={{ fontSize: 12, color: "rgba(248,113,113,0.85)", lineHeight: 1.65, fontWeight: 400 }}>
                    {lang === "ar"
                      ? "النتائج للاسترشاد فقط. يجب مراجعة مهندس مسؤول قبل التنفيذ."
                      : "Results are for reference only. Always verify with a licensed engineer before construction."
                    }
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.aside>
      </div>
    </AppLayout>
  );
}
