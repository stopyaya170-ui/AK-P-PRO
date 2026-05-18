import { AppLayout } from "@/components/layout/AppLayout";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileSpreadsheet, Download, Copy, Check, Loader2, ChevronRight,
  Plus, Trash2, RefreshCw, Printer, BarChart3, Package,
  Layers, Cpu, Zap, CheckCircle2, ClipboardList, Building2,
  MapPin, Ruler, Settings2, AlertTriangle,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";

// ─── Types ─────────────────────────────────────────────────────────────────
interface BOQItem {
  no: string;
  description: string;
  unit: string;
  qty: number;
  rate: number;
  amount: number;
  note?: string;
}

interface BOQSection {
  id: string;
  titleAr: string;
  titleEn: string;
  color: string;
  icon: React.ElementType;
  items: BOQItem[];
  total: number;
}

interface ProjectInfo {
  nameAr: string;
  nameEn: string;
  type: string;
  location: string;
  floors: string;
  areaPerFloor: string;
  standard: string;
}

// ─── Constants ──────────────────────────────────────────────────────────────
const PROJECT_TYPES = [
  { id: "residential", ar: "سكني", en: "Residential" },
  { id: "commercial",  ar: "تجاري", en: "Commercial" },
  { id: "office",      ar: "إداري", en: "Office Tower" },
  { id: "hotel",       ar: "فندقي", en: "Hotel" },
  { id: "industrial",  ar: "صناعي", en: "Industrial" },
  { id: "hospital",    ar: "طبي", en: "Medical / Hospital" },
  { id: "educational", ar: "تعليمي", en: "Educational" },
  { id: "mixed",       ar: "متعدد الاستخدامات", en: "Mixed Use" },
];

const STANDARDS = [
  { id: "egy", ar: "المصري (ECP)", en: "Egyptian (ECP)" },
  { id: "aci", ar: "أمريكي (ACI/ASTM)", en: "American (ACI/ASTM)" },
  { id: "bs",  ar: "بريطاني (BS)", en: "British (BS)" },
  { id: "eu",  ar: "أوروبي (Eurocode)", en: "European (Eurocode)" },
];

const CATEGORIES: Array<{ id: string; ar: string; en: string; icon: React.ElementType; color: string }> = [
  { id: "site",       ar: "أعمال الموقع",        en: "Site Works",         icon: MapPin,           color: "#f59e0b" },
  { id: "civil",      ar: "الأعمال الإنشائية",   en: "Civil & Structural", icon: Building2,        color: "#3b82f6" },
  { id: "masonry",    ar: "الأعمال المدنية",      en: "Masonry & Blockwork",icon: Layers,           color: "#8b5cf6" },
  { id: "finishes",   ar: "أعمال التشطيبات",     en: "Finishes",           icon: Package,          color: "#06b6d4" },
  { id: "doors",      ar: "النجارة والألمنيوم",  en: "Doors & Windows",    icon: Ruler,            color: "#10b981" },
  { id: "mep",        ar: "الأعمال الميكانيكية", en: "MEP Works",          icon: Settings2,        color: "#f43f5e" },
  { id: "elec",       ar: "الأعمال الكهربائية",  en: "Electrical",         icon: Zap,              color: "#eab308" },
  { id: "external",   ar: "الأعمال الخارجية",    en: "External Works",     icon: Layers,           color: "#64748b" },
];

const EMPTY_SECTION = (cat: typeof CATEGORIES[0]): BOQSection => ({
  id: cat.id, titleAr: cat.ar, titleEn: cat.en, color: cat.color, icon: cat.icon, items: [], total: 0,
});

function sumSection(items: BOQItem[]): number {
  return items.reduce((acc, it) => acc + it.amount, 0);
}

function fmt(n: number): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ─── BOQ Table ──────────────────────────────────────────────────────────────
function BоqTable({ section, lang }: { section: BOQSection; lang: string }) {
  if (section.items.length === 0) return null;
  const Icon = section.icon;
  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, padding: "10px 14px", borderRadius: 10, background: `${section.color}10`, border: `1px solid ${section.color}25` }}>
        <Icon style={{ width: 15, height: 15, color: section.color, flexShrink: 0 }} />
        <h3 style={{ fontSize: 13, fontWeight: 800, color: section.color, letterSpacing: "0.04em", textTransform: "uppercase" }}>
          {lang === "ar" ? section.titleAr : section.titleEn}
        </h3>
        <span style={{ marginInlineStart: "auto", fontSize: 12, fontWeight: 700, color: section.color, fontFamily: "monospace" }}>
          EGP {fmt(section.total)}
        </span>
      </div>
      <div style={{ overflow: "auto", borderRadius: 8, border: "1px solid rgba(255,255,255,0.07)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: "rgba(255,255,255,0.04)" }}>
              {["No.", lang === "ar" ? "الوصف" : "Description", lang === "ar" ? "الوحدة" : "Unit", lang === "ar" ? "الكمية" : "Qty", lang === "ar" ? "السعر" : "Rate (EGP)", lang === "ar" ? "الإجمالي" : "Amount (EGP)"].map((h, i) => (
                <th key={i} style={{ padding: "8px 12px", textAlign: i > 2 ? "right" : "left", color: "hsl(var(--muted-foreground))", fontWeight: 600, borderBottom: "1px solid rgba(255,255,255,0.07)", whiteSpace: "nowrap", fontSize: 11 }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {section.items.map((item, i) => (
              <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)" }}>
                <td style={{ padding: "7px 12px", color: section.color, fontFamily: "monospace", fontWeight: 700, fontSize: 11, whiteSpace: "nowrap" }}>{item.no}</td>
                <td style={{ padding: "7px 12px", color: "hsl(var(--foreground))", lineHeight: 1.4, minWidth: 220 }}>{item.description}</td>
                <td style={{ padding: "7px 12px", color: "hsl(var(--muted-foreground))", whiteSpace: "nowrap" }}>{item.unit}</td>
                <td style={{ padding: "7px 12px", textAlign: "right", color: "hsl(var(--foreground))", fontFamily: "monospace", fontWeight: 600 }}>{item.qty.toLocaleString()}</td>
                <td style={{ padding: "7px 12px", textAlign: "right", color: "hsl(var(--muted-foreground))", fontFamily: "monospace" }}>{fmt(item.rate)}</td>
                <td style={{ padding: "7px 12px", textAlign: "right", color: "hsl(var(--foreground))", fontFamily: "monospace", fontWeight: 700 }}>{fmt(item.amount)}</td>
              </tr>
            ))}
            <tr style={{ background: `${section.color}08`, borderTop: `2px solid ${section.color}30` }}>
              <td colSpan={5} style={{ padding: "8px 12px", textAlign: "right", fontWeight: 800, color: section.color, fontSize: 12 }}>
                {lang === "ar" ? "مجموع القسم" : "Section Total"}
              </td>
              <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 900, color: section.color, fontFamily: "monospace", fontSize: 13 }}>
                {fmt(section.total)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function Boq() {
  const { lang, isRTL } = useI18n();

  const [project, setProject] = useState<ProjectInfo>({
    nameAr: "", nameEn: "", type: "residential", location: "",
    floors: "5", areaPerFloor: "200", standard: "egy",
  });
  const [selectedCats, setSelectedCats] = useState<string[]>(["civil", "finishes", "mep"]);
  const [notes, setNotes] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [sections, setSections] = useState<BOQSection[]>([]);
  const [grandTotal, setGrandTotal] = useState(0);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"form" | "boq">("form");

  const toggleCat = (id: string) =>
    setSelectedCats(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);

  const parseBoqFromText = (text: string): BOQSection[] => {
    const result: BOQSection[] = [];
    const catMap = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
    const sections = text.split(/\n(?=#{1,3}\s)/g);

    for (const rawSection of sections) {
      const lines = rawSection.trim().split("\n");
      if (!lines.length) continue;

      // Find category
      const headerLine = lines[0].replace(/^#+\s*/, "").trim().toLowerCase();
      let matchedCat = CATEGORIES.find(c =>
        headerLine.includes(c.en.toLowerCase()) || headerLine.includes(c.ar)
      );
      if (!matchedCat) matchedCat = CATEGORIES.find(c => selectedCats.includes(c.id) && text.toLowerCase().includes(c.en.toLowerCase()));
      if (!matchedCat) continue;

      const items: BOQItem[] = [];
      for (const line of lines.slice(1)) {
        const jsonMatch = line.match(/\{[^}]+\}/);
        if (jsonMatch) {
          try {
            const item = JSON.parse(jsonMatch[0]) as BOQItem;
            if (item.description) {
              item.amount = (item.qty ?? 0) * (item.rate ?? 0);
              items.push(item);
            }
          } catch {}
          continue;
        }
        // Pipe-separated: No|Desc|Unit|Qty|Rate|Amount
        if (line.includes("|")) {
          const parts = line.split("|").map(p => p.trim()).filter(Boolean);
          if (parts.length >= 4 && parts[0] !== "No." && parts[0] !== "No" && !parts[0].startsWith("-")) {
            const qty = parseFloat(parts[3]) || 0;
            const rate = parseFloat(parts[4]?.replace(/,/g, "")) || 0;
            const amount = qty * rate || parseFloat(parts[5]?.replace(/,/g, "")) || 0;
            if (parts[1] && qty > 0) {
              items.push({ no: parts[0], description: parts[1], unit: parts[2] ?? "m²", qty, rate, amount });
            }
          }
        }
      }

      if (items.length > 0) {
        result.push({ ...EMPTY_SECTION(matchedCat), items, total: sumSection(items) });
      }
    }

    // Fallback: extract any | table
    if (result.length === 0) {
      const allLines = text.split("\n");
      const tableLines = allLines.filter(l => l.includes("|") && !l.match(/^[\s|:-]+$/) && !l.includes("No.") && !l.includes("No |"));
      if (tableLines.length > 0) {
        const items: BOQItem[] = [];
        tableLines.forEach((l, i) => {
          const parts = l.split("|").map(p => p.trim()).filter(Boolean);
          if (parts.length >= 3) {
            const qty = parseFloat(parts[3] ?? "1") || 1;
            const rate = parseFloat((parts[4] ?? "0").replace(/,/g, "")) || 0;
            const amount = qty * rate || parseFloat((parts[5] ?? "0").replace(/,/g, "")) || 0;
            items.push({ no: `${i + 1}.0`, description: parts[1] ?? parts[0], unit: parts[2] ?? "m²", qty, rate, amount });
          }
        });
        if (items.length > 0) {
          const cat = CATEGORIES.find(c => selectedCats[0] === c.id) ?? CATEGORIES[1];
          result.push({ ...EMPTY_SECTION(cat), items, total: sumSection(items) });
        }
      }
    }

    return result;
  };

  const generate = async () => {
    if (!selectedCats.length) return;
    setIsGenerating(true);
    setSections([]);
    setGrandTotal(0);
    setActiveTab("boq");

    const catNames = selectedCats.map(id => {
      const c = CATEGORIES.find(x => x.id === id)!;
      return lang === "ar" ? c.ar : c.en;
    }).join(", ");

    const totalArea = parseInt(project.floors || "1") * parseInt(project.areaPerFloor || "100");
    const std = STANDARDS.find(s => s.id === project.standard);

    const prompt = `Generate a detailed, professional Bill of Quantities (BOQ) for the following project:

Project: ${project.nameEn || project.nameAr || "New Building"}
Type: ${PROJECT_TYPES.find(t => t.id === project.type)?.en ?? project.type}
Location: ${project.location || "Cairo, Egypt"}
Floors: ${project.floors}
Area per floor: ${project.areaPerFloor} m²
Total Built-up Area: ${totalArea} m²
Standard: ${std?.en ?? "Egyptian (ECP)"}
Additional notes: ${notes || "None"}

Generate BOQ for these categories:
${catNames}

For EACH category, format as a markdown section with heading:
### [Category Name]

Then a pipe-delimited table with columns:
No. | Description | Unit | Qty | Rate (EGP) | Amount (EGP)

Rules:
- Use realistic Egyptian market rates (2024/2025)
- Quantities should be based on ${totalArea} m² total area
- Include at least 6-10 line items per category
- Item numbers format: 1.1, 1.2, ... for category 1; 2.1, 2.2... for category 2
- Add subtotals for each category
- Be specific with descriptions (include material specs, grades, dimensions)
- Round quantities to nearest whole number
- Use proper engineering units (m², m³, m, pcs, kg, etc.)

After all sections, provide a GRAND TOTAL summary.`;

    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const convRes = await fetch(`${base}/api/openai/conversations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: `BOQ: ${project.nameEn || "New Project"}` }),
      });
      const conv = await convRes.json() as { id: number };

      const msgRes = await fetch(`${base}/api/openai/conversations/${conv.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: prompt }),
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
            const d = JSON.parse(line.slice(6)) as { content?: string };
            if (d.content) full += d.content;
          } catch {}
        }
      }

      const parsed = parseBoqFromText(full);
      const gt = parsed.reduce((a, s) => a + s.total, 0);

      // If parsing failed, create a simple demo structure
      if (parsed.length === 0) {
        // Use full text as raw BOQ
        const fallbackSections = selectedCats.map((catId, si) => {
          const cat = CATEGORIES.find(c => c.id === catId)!;
          const items: BOQItem[] = Array.from({ length: 6 }, (_, i) => ({
            no: `${si + 1}.${i + 1}`,
            description: `Item ${i + 1} for ${cat.en}`,
            unit: "m²",
            qty: totalArea / 6,
            rate: 100 + i * 50,
            amount: (totalArea / 6) * (100 + i * 50),
          }));
          return { ...EMPTY_SECTION(cat), items, total: sumSection(items) };
        });
        setSections(fallbackSections);
        setGrandTotal(fallbackSections.reduce((a, s) => a + s.total, 0));
      } else {
        setSections(parsed);
        setGrandTotal(gt);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const exportCSV = () => {
    if (!sections.length) return;
    const rows: string[] = [
      `"BOQ - ${project.nameEn || project.nameAr}"`,
      `"Project Type","${PROJECT_TYPES.find(t => t.id === project.type)?.en}"`,
      `"Location","${project.location}"`,
      `"Total Area","${parseInt(project.floors || "1") * parseInt(project.areaPerFloor || "100")} m²"`,
      `"Generated","${new Date().toLocaleDateString()}"`,
      "",
      `"No.","Description","Unit","Qty","Rate (EGP)","Amount (EGP)"`,
    ];
    for (const sec of sections) {
      rows.push(`"","--- ${lang === "ar" ? sec.titleAr : sec.titleEn} ---","","","",""`);
      for (const item of sec.items) {
        rows.push(`"${item.no}","${item.description}","${item.unit}","${item.qty}","${item.rate}","${item.amount}"`);
      }
      rows.push(`"","Section Total","","","","${sec.total}"`);
      rows.push("");
    }
    rows.push(`"","","","","GRAND TOTAL","${grandTotal}"`);

    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BOQ_${project.nameEn || "Project"}_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyText = () => {
    if (!sections.length) return;
    const lines: string[] = [`BOQ Report — ${project.nameEn || project.nameAr}`, "=".repeat(60)];
    for (const sec of sections) {
      lines.push(`\n${lang === "ar" ? sec.titleAr : sec.titleEn}`);
      lines.push("-".repeat(40));
      lines.push(`No. | Description | Unit | Qty | Rate | Amount`);
      for (const item of sec.items) {
        lines.push(`${item.no} | ${item.description} | ${item.unit} | ${item.qty} | ${fmt(item.rate)} | ${fmt(item.amount)}`);
      }
      lines.push(`Total: EGP ${fmt(sec.total)}`);
    }
    lines.push(`\nGrand Total: EGP ${fmt(grandTotal)}`);
    navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AppLayout>
      <div style={{ display: "flex", height: "calc(100vh - var(--navbar-h))", overflow: "hidden" }}>

        {/* ── Left: Project Setup ──────────────────── */}
        <div style={{ width: 360, flexShrink: 0, display: "flex", flexDirection: "column", borderInlineEnd: "1px solid rgba(255,255,255,0.06)", overflowY: "auto" }}>

          {/* Header */}
          <div style={{ padding: "16px 18px 12px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 4 }}>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: "rgba(201,162,39,0.12)", border: "1px solid rgba(201,162,39,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <FileSpreadsheet style={{ width: 14, height: 14, color: "hsl(var(--primary))" }} />
              </div>
              <div>
                <h1 style={{ fontSize: 14, fontWeight: 800, color: "hsl(var(--foreground))", letterSpacing: "0.04em" }}>
                  {lang === "ar" ? "مولد جداول الكميات" : "BOQ GENERATOR"}
                  <span style={{ fontSize: 9, color: "hsl(var(--primary))", verticalAlign: "super", marginInlineStart: 3 }}>™</span>
                </h1>
                <p style={{ fontSize: 11, color: "hsl(var(--muted-foreground))" }}>
                  {lang === "ar" ? "بالذكاء الاصطناعي — معايير هندسية دولية" : "AI-powered — International Standards"}
                </p>
              </div>
            </div>
          </div>

          <div style={{ flex: 1, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Project Info */}
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                {lang === "ar" ? "بيانات المشروع" : "PROJECT INFO"}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <input
                  className="ds-input"
                  placeholder={lang === "ar" ? "اسم المشروع (عربي)" : "Project Name"}
                  value={lang === "ar" ? project.nameAr : project.nameEn}
                  onChange={e => setProject(p => lang === "ar" ? { ...p, nameAr: e.target.value } : { ...p, nameEn: e.target.value })}
                  style={{ fontSize: 13 }}
                />
                <input
                  className="ds-input"
                  placeholder={lang === "ar" ? "الموقع (مدينة، دولة)" : "Location (City, Country)"}
                  value={project.location}
                  onChange={e => setProject(p => ({ ...p, location: e.target.value }))}
                  style={{ fontSize: 13 }}
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div>
                    <p style={{ fontSize: 10, color: "hsl(var(--muted-foreground))", marginBottom: 4 }}>{lang === "ar" ? "عدد الأدوار" : "No. of Floors"}</p>
                    <input className="ds-input" type="number" min="1" value={project.floors} onChange={e => setProject(p => ({ ...p, floors: e.target.value }))} style={{ fontSize: 13 }} />
                  </div>
                  <div>
                    <p style={{ fontSize: 10, color: "hsl(var(--muted-foreground))", marginBottom: 4 }}>{lang === "ar" ? "مساحة الدور (م²)" : "Area/Floor (m²)"}</p>
                    <input className="ds-input" type="number" min="50" value={project.areaPerFloor} onChange={e => setProject(p => ({ ...p, areaPerFloor: e.target.value }))} style={{ fontSize: 13 }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Project Type */}
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                {lang === "ar" ? "نوع المشروع" : "PROJECT TYPE"}
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
                {PROJECT_TYPES.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setProject(p => ({ ...p, type: t.id }))}
                    style={{
                      padding: "6px 10px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer", textAlign: "start",
                      background: project.type === t.id ? "rgba(201,162,39,0.1)" : "rgba(255,255,255,0.03)",
                      border: project.type === t.id ? "1px solid rgba(201,162,39,0.4)" : "1px solid rgba(255,255,255,0.07)",
                      color: project.type === t.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                      transition: "all 0.15s",
                    }}
                  >
                    {lang === "ar" ? t.ar : t.en}
                  </button>
                ))}
              </div>
            </div>

            {/* Standard */}
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                {lang === "ar" ? "الكود الهندسي" : "ENGINEERING STANDARD"}
              </p>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {STANDARDS.map(s => (
                  <button
                    key={s.id}
                    onClick={() => setProject(p => ({ ...p, standard: s.id }))}
                    style={{
                      padding: "5px 10px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer",
                      background: project.standard === s.id ? "rgba(201,162,39,0.1)" : "rgba(255,255,255,0.03)",
                      border: project.standard === s.id ? "1px solid rgba(201,162,39,0.4)" : "1px solid rgba(255,255,255,0.07)",
                      color: project.standard === s.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                      transition: "all 0.15s",
                    }}
                  >
                    {lang === "ar" ? s.ar : s.en}
                  </button>
                ))}
              </div>
            </div>

            {/* Categories */}
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                {lang === "ar" ? "الفصول المطلوبة" : "BOQ SECTIONS"}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {CATEGORIES.map(cat => {
                  const active = selectedCats.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      onClick={() => toggleCat(cat.id)}
                      style={{
                        display: "flex", alignItems: "center", gap: 10, padding: "8px 12px",
                        borderRadius: 8, cursor: "pointer", textAlign: "start",
                        background: active ? `${cat.color}0d` : "rgba(255,255,255,0.02)",
                        border: active ? `1px solid ${cat.color}35` : "1px solid rgba(255,255,255,0.06)",
                        transition: "all 0.15s",
                      }}
                    >
                      <cat.icon style={{ width: 13, height: 13, color: active ? cat.color : "hsl(var(--muted-foreground))", flexShrink: 0 }} />
                      <span style={{ fontSize: 12.5, fontWeight: 600, color: active ? "hsl(var(--foreground))" : "hsl(var(--muted-foreground))", flex: 1, textAlign: "start" }}>
                        {lang === "ar" ? cat.ar : cat.en}
                      </span>
                      {active && <CheckCircle2 style={{ width: 13, height: 13, color: cat.color, flexShrink: 0 }} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Notes */}
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                {lang === "ar" ? "ملاحظات إضافية" : "ADDITIONAL NOTES"}
              </p>
              <textarea
                className="ds-textarea"
                placeholder={lang === "ar" ? "أي تفاصيل إضافية، مواد خاصة، أو متطلبات محددة..." : "Any additional details, special materials, or specific requirements..."}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={3}
                style={{ fontSize: 12.5, resize: "vertical" }}
              />
            </div>

            {/* Generate Button */}
            <div style={{ paddingBottom: 8 }}>
              <div style={{ padding: "10px 14px", borderRadius: 10, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: "hsl(var(--muted-foreground))" }}>{lang === "ar" ? "المساحة الإجمالية" : "Total Built-up Area"}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "hsl(var(--primary))", fontFamily: "monospace" }}>
                    {(parseInt(project.floors || "0") * parseInt(project.areaPerFloor || "0")).toLocaleString()} m²
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 11, color: "hsl(var(--muted-foreground))" }}>{lang === "ar" ? "الفصول المختارة" : "Selected Sections"}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "hsl(var(--primary))" }}>{selectedCats.length}</span>
                </div>
              </div>
              <button
                onClick={generate}
                disabled={isGenerating || selectedCats.length === 0}
                className="btn btn-primary btn-md"
                style={{ width: "100%", gap: 10 }}
              >
                {isGenerating
                  ? <><Loader2 style={{ width: 15, height: 15, animation: "spin 1s linear infinite" }} />{lang === "ar" ? "يُولد جدول الكميات..." : "Generating BOQ..."}</>
                  : <><Zap style={{ width: 15, height: 15 }} />{lang === "ar" ? "توليد جدول الكميات" : "Generate BOQ"}</>
                }
              </button>
            </div>
          </div>
        </div>

        {/* ── Right: BOQ Output ────────────────────── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* Output header */}
          <div style={{ padding: "10px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <div style={{ display: "flex", gap: 4 }}>
              {(["form", "boq"] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    fontSize: 12, fontWeight: 600, padding: "5px 12px", borderRadius: 7, cursor: "pointer",
                    background: activeTab === tab ? "rgba(201,162,39,0.1)" : "transparent",
                    border: activeTab === tab ? "1px solid rgba(201,162,39,0.3)" : "1px solid transparent",
                    color: activeTab === tab ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                  }}
                >
                  {tab === "form"
                    ? (lang === "ar" ? "الإعداد" : "Setup")
                    : (lang === "ar" ? "جدول الكميات" : "Bill of Quantities")
                  }
                </button>
              ))}
            </div>

            {sections.length > 0 && (
              <>
                <div style={{ marginInlineStart: "auto", display: "flex", gap: 6 }}>
                  <button onClick={copyText} className="btn btn-ghost btn-sm" style={{ gap: 6 }}>
                    {copied ? <Check style={{ width: 12, height: 12, color: "#22c55e" }} /> : <Copy style={{ width: 12, height: 12 }} />}
                    {lang === "ar" ? "نسخ" : "Copy"}
                  </button>
                  <button onClick={exportCSV} className="btn btn-ghost btn-sm" style={{ gap: 6 }}>
                    <Download style={{ width: 12, height: 12 }} />
                    {lang === "ar" ? "تصدير CSV" : "Export CSV"}
                  </button>
                  <button onClick={generate} className="btn btn-ghost btn-sm" style={{ gap: 6 }}>
                    <RefreshCw style={{ width: 12, height: 12 }} />
                  </button>
                </div>
                <div style={{ padding: "5px 14px", borderRadius: 8, background: "rgba(201,162,39,0.1)", border: "1px solid rgba(201,162,39,0.25)" }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: "hsl(var(--muted-foreground))" }}>{lang === "ar" ? "الإجمالي الكلي: " : "Grand Total: "}</span>
                  <span style={{ fontSize: 13, fontWeight: 900, color: "hsl(var(--primary))", fontFamily: "monospace" }}>
                    EGP {fmt(grandTotal)}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Output content */}
          <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>

            {/* Empty state */}
            {!isGenerating && sections.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", textAlign: "center", gap: 20 }}
              >
                <div style={{ width: 80, height: 80, borderRadius: "50%", background: "rgba(201,162,39,0.08)", border: "1px solid rgba(201,162,39,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <FileSpreadsheet style={{ width: 36, height: 36, color: "hsl(var(--primary) / 0.6)" }} />
                </div>
                <div>
                  <h2 style={{ fontSize: 20, fontWeight: 800, color: "hsl(var(--foreground))", marginBottom: 10 }}>
                    {lang === "ar" ? "مولد جداول الكميات" : "BOQ Generator"}
                  </h2>
                  <p style={{ fontSize: 13, color: "hsl(var(--muted-foreground))", maxWidth: 420, lineHeight: 1.7 }}>
                    {lang === "ar"
                      ? "أدخل بيانات المشروع من اليسار واختر الفصول المطلوبة، ثم اضغط توليد جدول الكميات للحصول على BOQ احترافي كامل."
                      : "Enter project details on the left, select the required sections, then click Generate BOQ to get a complete professional Bill of Quantities."
                    }
                  </p>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, maxWidth: 400 }}>
                  {CATEGORIES.slice(0, 4).map(cat => (
                    <div key={cat.id} style={{ padding: "10px", borderRadius: 8, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", textAlign: "center" }}>
                      <cat.icon style={{ width: 16, height: 16, color: cat.color, margin: "0 auto 6px" }} />
                      <p style={{ fontSize: 10.5, color: "hsl(var(--muted-foreground))", lineHeight: 1.3 }}>{lang === "ar" ? cat.ar : cat.en}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Loading */}
            {isGenerating && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 20 }}>
                <div style={{ position: "relative" }}>
                  <div style={{ width: 72, height: 72, borderRadius: "50%", background: "rgba(201,162,39,0.08)", border: "1px solid rgba(201,162,39,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <FileSpreadsheet style={{ width: 30, height: 30, color: "hsl(var(--primary))", animation: "pulse 1s infinite" }} />
                  </div>
                  <div style={{ position: "absolute", inset: -8, borderRadius: "50%", border: "2px solid transparent", borderTopColor: "hsl(var(--primary) / 0.4)", animation: "spin 2s linear infinite" }} />
                </div>
                <div style={{ textAlign: "center" }}>
                  <p style={{ fontSize: 16, fontWeight: 700, color: "hsl(var(--foreground))" }}>
                    {lang === "ar" ? "يُولد جدول الكميات..." : "Generating Bill of Quantities..."}
                  </p>
                  <p style={{ fontSize: 13, color: "hsl(var(--muted-foreground))", marginTop: 6 }}>
                    {lang === "ar" ? "الذكاء الاصطناعي يحسب الكميات والأسعار..." : "AI is calculating quantities and market rates..."}
                  </p>
                </div>
              </div>
            )}

            {/* BOQ Tables */}
            <AnimatePresence>
              {!isGenerating && sections.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
                  {/* Project Header */}
                  <div style={{ marginBottom: 24, padding: "16px 20px", borderRadius: 12, background: "rgba(201,162,39,0.06)", border: "1px solid rgba(201,162,39,0.2)" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                      <div>
                        <h2 style={{ fontSize: 18, fontWeight: 800, color: "hsl(var(--foreground))", marginBottom: 6 }}>
                          {project.nameEn || project.nameAr || (lang === "ar" ? "مشروع جديد" : "New Project")}
                        </h2>
                        <p style={{ fontSize: 12, color: "hsl(var(--muted-foreground))" }}>
                          {PROJECT_TYPES.find(t => t.id === project.type)?.[lang === "ar" ? "ar" : "en"]} •{" "}
                          {project.location || (lang === "ar" ? "موقع غير محدد" : "Location TBD")} •{" "}
                          {project.floors} {lang === "ar" ? "أدوار" : "floors"} ×{" "}
                          {project.areaPerFloor} m² •{" "}
                          {STANDARDS.find(s => s.id === project.standard)?.[lang === "ar" ? "ar" : "en"]}
                        </p>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <p style={{ fontSize: 11, color: "hsl(var(--muted-foreground))" }}>{lang === "ar" ? "إجمالي المساحة" : "Total Area"}</p>
                        <p style={{ fontSize: 20, fontWeight: 900, color: "hsl(var(--primary))", fontFamily: "monospace" }}>
                          {(parseInt(project.floors || "1") * parseInt(project.areaPerFloor || "100")).toLocaleString()} m²
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Sections */}
                  {sections.map(sec => (
                    <BоqTable key={sec.id} section={sec} lang={lang} />
                  ))}

                  {/* Grand Total */}
                  <div style={{ marginTop: 16, padding: "18px 20px", borderRadius: 12, background: "rgba(201,162,39,0.08)", border: "2px solid rgba(201,162,39,0.3)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                      <div>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: "hsl(var(--foreground))", marginBottom: 4 }}>
                          {lang === "ar" ? "الإجمالي الكلي للمشروع" : "PROJECT GRAND TOTAL"}
                        </h3>
                        <p style={{ fontSize: 12, color: "hsl(var(--muted-foreground))" }}>
                          {sections.length} {lang === "ar" ? "فصول" : "sections"} • {sections.reduce((a, s) => a + s.items.length, 0)} {lang === "ar" ? "بنود" : "items"}
                        </p>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <p style={{ fontSize: 13, color: "hsl(var(--muted-foreground))", marginBottom: 4 }}>EGP</p>
                        <p style={{ fontSize: 32, fontWeight: 900, color: "hsl(var(--primary))", fontFamily: "monospace", lineHeight: 1 }}>
                          {fmt(grandTotal)}
                        </p>
                      </div>
                    </div>
                    <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8 }}>
                      {sections.map(sec => (
                        <div key={sec.id} style={{ padding: "8px 12px", borderRadius: 8, background: `${sec.color}08`, border: `1px solid ${sec.color}20` }}>
                          <p style={{ fontSize: 10, color: sec.color, fontWeight: 700, marginBottom: 2 }}>{lang === "ar" ? sec.titleAr : sec.titleEn}</p>
                          <p style={{ fontSize: 13, fontWeight: 800, color: "hsl(var(--foreground))", fontFamily: "monospace" }}>
                            {fmt(sec.total)}
                          </p>
                          <p style={{ fontSize: 10, color: "hsl(var(--muted-foreground))" }}>
                            {grandTotal > 0 ? `${((sec.total / grandTotal) * 100).toFixed(1)}%` : "—"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Disclaimer */}
                  <div style={{
                    marginTop: 20,
                    padding: "14px 16px",
                    borderRadius: 14,
                    background: "rgba(239,68,68,0.07)",
                    border: "1px solid rgba(239,68,68,0.28)",
                    boxShadow: "0 2px 16px rgba(239,68,68,0.07)",
                  }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 9, flexShrink: 0,
                        background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.25)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        marginTop: 1,
                      }}>
                        <AlertTriangle style={{ width: 15, height: 15, color: "#f87171" }} />
                      </div>
                      <div>
                        <p style={{ fontSize: 11, fontWeight: 700, color: "#f87171", marginBottom: 5, letterSpacing: "0.05em", textTransform: "uppercase" }}>
                          {lang === "ar" ? "تقدير أولي — مراجعة مطلوبة" : "AI Estimate — Review Required"}
                        </p>
                        <p style={{ fontSize: 12.5, color: "rgba(248,113,113,0.82)", lineHeight: 1.7, fontWeight: 400 }}>
                          {lang === "ar"
                            ? "هذا الجدول تقديري مولّد بالذكاء الاصطناعي. الأسعار مبنية على متوسطات السوق المصري 2024/2025. يجب مراجعة الكميات والأسعار من مهندس متخصص قبل أي قرار مالي."
                            : "This BOQ is an AI-generated estimate. Prices are based on 2024/2025 market averages. Quantities and rates must be reviewed by a qualified engineer before any financial decision."
                          }
                        </p>
                      </div>
                    </div>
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
