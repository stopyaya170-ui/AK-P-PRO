import { AppLayout } from "@/components/layout/AppLayout";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Image, Loader2, Download, Sparkles, ChevronRight, X, Zap, Star, Eye, AlertTriangle,
} from "lucide-react";
import { useGenerateOpenaiImage, useGenerateGeminiImage } from "@workspace/api-client-react";
import { useI18n } from "@/lib/i18n";

type ModelId = "gpt-image-1" | "nano-banana-2" | "nano-banana-pro" | "hi-dream";

interface ModelDef {
  id: ModelId;
  name: string;
  badge: string;
  badgeColor: string;
  provider: string;
  providerColor: string;
  desc: string;
  icon: typeof Sparkles;
  speed: "fast" | "medium" | "slow";
  quality: number;
  backend: "openai" | "gemini-flash" | "gemini-pro";
}

const MODELS: ModelDef[] = [
  {
    id: "gpt-image-1",
    name: "GPT-Image-1",
    badge: "OpenAI",
    badgeColor: "#10a37f",
    provider: "OpenAI",
    providerColor: "#10a37f",
    desc: "High-quality photorealistic architectural images powered by OpenAI's flagship vision model.",
    icon: Sparkles,
    speed: "medium",
    quality: 92,
    backend: "openai",
  },
  {
    id: "nano-banana-2",
    name: "Nano Banana 2",
    badge: "Gemini Flash",
    badgeColor: "#4285F4",
    provider: "Google Gemini",
    providerColor: "#4285F4",
    desc: "Ultra-fast image generation using Gemini's native flash image model — perfect for rapid design iteration.",
    icon: Zap,
    speed: "fast",
    quality: 83,
    backend: "gemini-flash",
  },
  {
    id: "nano-banana-pro",
    name: "Nano Banana Pro",
    badge: "Gemini Pro",
    badgeColor: "#8B5CF6",
    provider: "Google Gemini",
    providerColor: "#8B5CF6",
    desc: "Premium-grade image generation using Gemini's pro image model. Exceptional detail and accuracy.",
    icon: Star,
    speed: "slow",
    quality: 97,
    backend: "gemini-pro",
  },
  {
    id: "hi-dream",
    name: "HiDream",
    badge: "Gemini Pro",
    badgeColor: "#F59E0B",
    provider: "Google Gemini",
    providerColor: "#F59E0B",
    desc: "Dreamy, ultra-detailed architectural visualizations with cinematic lighting and photorealistic texture.",
    icon: Eye,
    speed: "slow",
    quality: 99,
    backend: "gemini-pro",
  },
];

const STYLE_PRESETS = [
  { label: "Photorealistic", prompt: "photorealistic architectural render, ultra-detailed, 8K, professional photography" },
  { label: "Conceptual Sketch", prompt: "architectural concept sketch, hand-drawn style, charcoal pencil, white paper" },
  { label: "Night Render", prompt: "dramatic night architectural render, glowing lights, reflections, cinematic" },
  { label: "Aerial View", prompt: "aerial bird's eye view architectural render, masterplan, urban context" },
  { label: "Interior Design", prompt: "luxury interior architectural render, warm lighting, modern furniture" },
  { label: "Minimalist", prompt: "minimalist architectural render, clean lines, white concrete, soft shadows" },
];

const EXAMPLES = [
  "40-story glass curtain wall tower in downtown Dubai with parametric facade",
  "Arabic cultural center with mashrabiya lattice facade and modern materials",
  "Luxury residential villa with infinity pool overlooking desert landscape",
  "Contemporary mosque with translucent ETFE roof and geometric patterns",
  "Mixed-use waterfront development with cascading terraces and blue steel cladding",
  "Parametric concert hall with wave-form wooden ceiling and ambient lighting",
];

function QualityBar({ value }: { value: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ flex: 1, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
        <div style={{ width: `${value}%`, height: "100%", background: `linear-gradient(90deg, hsl(var(--primary)), #f0c040)`, borderRadius: 2 }} />
      </div>
      <span className="ds-caption" style={{ fontFamily: "monospace", color: "hsl(var(--primary))", textTransform: "none", letterSpacing: 0, fontWeight: 700, fontSize: 10 }}>{value}%</span>
    </div>
  );
}

export default function ImageStudio() {
  const { t, isRTL } = useI18n();
  const [selectedModel, setSelectedModel] = useState<ModelId>("gpt-image-1");
  const [prompt, setPrompt] = useState("");
  const [stylePreset, setStylePreset] = useState<string | null>(null);
  const [generatedImg, setGeneratedImg] = useState<string | null>(null);
  const [generatedMime, setGeneratedMime] = useState<string>("image/png");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{ src: string; prompt: string; model: string }>>([]);

  const generateOpenAI = useGenerateOpenaiImage();
  const generateGemini = useGenerateGeminiImage();

  const currentModel = MODELS.find(m => m.id === selectedModel)!;

  const buildFullPrompt = () => {
    let full = prompt;
    if (stylePreset) full = `${full}, ${stylePreset}`;
    return full;
  };

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;
    setIsGenerating(true);
    setError(null);
    const fullPrompt = buildFullPrompt();
    try {
      if (currentModel.backend === "openai") {
        const r = await generateOpenAI.mutateAsync({ data: { prompt: fullPrompt } });
        const src = `data:image/png;base64,${r.b64_json}`;
        setGeneratedImg(src);
        setGeneratedMime("image/png");
        setHistory(h => [{ src, prompt: fullPrompt, model: currentModel.name }, ...h].slice(0, 8));
      } else {
        const modelParam = currentModel.backend === "gemini-pro" ? currentModel.id : undefined;
        const r = await generateGemini.mutateAsync({ data: { prompt: fullPrompt, ...(modelParam ? { model: modelParam } : {}) } });
        const mime = r.mimeType ?? "image/png";
        const src = `data:${mime};base64,${r.b64_json}`;
        setGeneratedImg(src);
        setGeneratedMime(mime);
        setHistory(h => [{ src, prompt: fullPrompt, model: currentModel.name }, ...h].slice(0, 8));
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to generate image");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <AppLayout>
      <div className="ds-container" style={{ paddingTop: 32, paddingBottom: 48 }}>
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 32 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <div className="icon-box icon-box-md icon-box-glow">
              <Image style={{ width: 18, height: 18, color: "hsl(var(--primary))" }} />
            </div>
            <h1 className="ds-h3">Image Studio</h1>
            <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6, background: "rgba(201,162,39,0.12)", border: "1px solid rgba(201,162,39,0.25)", color: "hsl(var(--primary))", letterSpacing: "0.05em" }}>PRO</span>
          </div>
          <p className="ds-body" style={{ color: "hsl(var(--muted-foreground))", paddingInlineStart: 52 }}>
            توليد صور معمارية احترافية بأقوى نماذج الذكاء الاصطناعي
          </p>
        </motion.div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 24, alignItems: "start" }}>
          {/* Left column */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Model Selector */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="ds-card" style={{ padding: 20 }}>
              <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 14 }}>اختر نموذج التوليد</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10 }}>
                {MODELS.map(m => (
                  <button
                    key={m.id}
                    onClick={() => setSelectedModel(m.id)}
                    style={{
                      padding: "14px 16px", borderRadius: "var(--r-btn)", cursor: "pointer",
                      background: selectedModel === m.id ? "rgba(201,162,39,0.07)" : "rgba(255,255,255,0.02)",
                      border: selectedModel === m.id ? "1px solid rgba(201,162,39,0.35)" : "1px solid rgba(255,255,255,0.07)",
                      textAlign: "start", transition: "all var(--dur-fast)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <m.icon style={{ width: 14, height: 14, color: selectedModel === m.id ? "hsl(var(--primary))" : m.providerColor, flexShrink: 0 }} />
                      <span className="ds-small" style={{ fontWeight: 700, color: selectedModel === m.id ? "hsl(var(--primary))" : "hsl(var(--foreground))" }}>{m.name}</span>
                      <span style={{
                        fontSize: 9, fontWeight: 700, padding: "1px 6px", borderRadius: 4,
                        background: `${m.badgeColor}22`, border: `1px solid ${m.badgeColor}44`,
                        color: m.badgeColor, letterSpacing: "0.04em", marginInlineStart: "auto",
                      }}>{m.badge}</span>
                    </div>
                    <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", lineHeight: 1.4, textTransform: "none", letterSpacing: 0, fontWeight: 400, marginBottom: 8, fontSize: 10 }}>
                      {m.desc}
                    </p>
                    <QualityBar value={m.quality} />
                    <div style={{ display: "flex", gap: 8, marginTop: 6, alignItems: "center" }}>
                      <span className="ds-caption" style={{ textTransform: "none", letterSpacing: 0, fontSize: 9, color: m.speed === "fast" ? "#22c55e" : m.speed === "medium" ? "#f59e0b" : "#8B5CF6" }}>
                        ● {m.speed === "fast" ? "سريع" : m.speed === "medium" ? "متوسط" : "عالي الجودة"}
                      </span>
                      {selectedModel === m.id && (
                        <span className="ds-caption" style={{ textTransform: "none", letterSpacing: 0, fontSize: 9, color: "hsl(var(--primary))", marginInlineStart: "auto" }}>✓ محدد</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Prompt */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="ds-card" style={{ padding: 20 }}>
              <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 12 }}>صف تصميمك</p>
              <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                placeholder="مثال: برج زجاجي من 40 طابقاً بواجهة بارامترية في وسط دبي..."
                className="ds-textarea"
                rows={4}
                style={{ marginBottom: 12 }}
              />

              {/* Style Presets */}
              <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 8 }}>نمط الصورة (اختياري)</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
                {STYLE_PRESETS.map(s => (
                  <button
                    key={s.label}
                    onClick={() => setStylePreset(stylePreset === s.prompt ? null : s.prompt)}
                    style={{
                      padding: "4px 10px", borderRadius: 6, fontSize: 11, fontWeight: 500, cursor: "pointer",
                      background: stylePreset === s.prompt ? "rgba(201,162,39,0.1)" : "transparent",
                      border: stylePreset === s.prompt ? "1px solid rgba(201,162,39,0.35)" : "1px solid rgba(255,255,255,0.08)",
                      color: stylePreset === s.prompt ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                      transition: "all var(--dur-fast)",
                    }}
                  >{s.label}</button>
                ))}
              </div>

              {error && (
                <div style={{
                  padding: "12px 14px",
                  borderRadius: 12,
                  background: "rgba(239,68,68,0.08)",
                  border: "1px solid rgba(239,68,68,0.28)",
                  boxShadow: "0 2px 12px rgba(239,68,68,0.08)",
                  marginBottom: 14,
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                }}>
                  <div style={{
                    width: 26, height: 26, borderRadius: 7, flexShrink: 0,
                    background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.25)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <AlertTriangle style={{ width: 13, height: 13, color: "#f87171" }} />
                  </div>
                  <p style={{ fontSize: 12.5, color: "rgba(248,113,113,0.88)", lineHeight: 1.6, paddingTop: 3 }}>
                    {error}
                  </p>
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={!prompt.trim() || isGenerating}
                className="btn btn-primary btn-lg"
                style={{ width: "100%", gap: 10 }}
              >
                {isGenerating ? (
                  <><Loader2 style={{ width: 18, height: 18, animation: "spin 1s linear infinite" }} /> جارٍ التوليد بـ {currentModel.name}...</>
                ) : (
                  <><Sparkles style={{ width: 18, height: 18 }} /> توليد بـ {currentModel.name}</>
                )}
              </button>
            </motion.div>

            {/* Examples */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="ds-card" style={{ padding: 20 }}>
              <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 12 }}>أمثلة سريعة</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {EXAMPLES.map(ex => (
                  <button
                    key={ex}
                    onClick={() => setPrompt(ex)}
                    className="ds-small"
                    style={{
                      textAlign: "start", padding: "10px 12px", borderRadius: 10,
                      border: "1px solid rgba(255,255,255,0.06)", background: "transparent",
                      color: "hsl(var(--muted-foreground))", cursor: "pointer",
                      display: "flex", alignItems: "center", gap: 8,
                      transition: "all var(--dur-fast)",
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(201,162,39,0.2)"; e.currentTarget.style.color = "hsl(var(--foreground))"; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)"; e.currentTarget.style.color = "hsl(var(--muted-foreground))"; }}
                  >
                    <ChevronRight style={{ width: 12, height: 12, color: "hsl(var(--primary))", flexShrink: 0, transform: isRTL ? "rotate(180deg)" : undefined }} />
                    {ex}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Right column - Output */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Generated image */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="ds-card" style={{ padding: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))" }}>الصورة المُولَّدة</p>
                {generatedImg && (
                  <a
                    href={generatedImg}
                    download={`ak-studio-${Date.now()}.png`}
                    className="btn btn-ghost btn-sm"
                    style={{ gap: 6, padding: "4px 10px", fontSize: 11 }}
                  >
                    <Download style={{ width: 12, height: 12 }} /> تحميل
                  </a>
                )}
              </div>

              <AnimatePresence mode="wait">
                {isGenerating ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    style={{
                      aspectRatio: "1/1", borderRadius: 12, background: "rgba(255,255,255,0.02)",
                      border: "1px solid rgba(255,255,255,0.06)",
                      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16,
                    }}
                  >
                    <div style={{ position: "relative" }}>
                      <div style={{
                        width: 64, height: 64, borderRadius: "50%",
                        border: "2px solid rgba(201,162,39,0.15)",
                        borderTop: "2px solid hsl(var(--primary))",
                        animation: "spin 1s linear infinite",
                      }} />
                      <currentModel.icon style={{ width: 24, height: 24, color: "hsl(var(--primary))", position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)" }} />
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <p className="ds-small" style={{ fontWeight: 600, marginBottom: 4 }}>{currentModel.name}</p>
                      <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>جارٍ توليد صورتك المعمارية...</p>
                    </div>
                  </motion.div>
                ) : generatedImg ? (
                  <motion.div
                    key="image"
                    initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                    style={{ position: "relative" }}
                  >
                    <img
                      src={generatedImg} alt="Generated"
                      style={{ width: "100%", borderRadius: 12, border: "1px solid rgba(255,255,255,0.08)", display: "block" }}
                    />
                    <div style={{
                      position: "absolute", bottom: 8, insetInlineStart: 8,
                      background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)",
                      borderRadius: 6, padding: "3px 8px",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}>
                      <span style={{ fontSize: 10, fontWeight: 600, color: currentModel.providerColor }}>{currentModel.name}</span>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    style={{
                      aspectRatio: "1/1", borderRadius: 12,
                      background: "rgba(255,255,255,0.02)", border: "1px dashed rgba(255,255,255,0.08)",
                      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12,
                    }}
                  >
                    <div className="icon-box icon-box-lg" style={{ background: "rgba(201,162,39,0.04)", border: "1px solid rgba(201,162,39,0.1)" }}>
                      <Image style={{ width: 24, height: 24, color: "hsl(var(--muted-foreground))" }} />
                    </div>
                    <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>ستظهر صورتك هنا</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* History */}
            {history.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ds-card" style={{ padding: 16 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                  <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))" }}>السجل</p>
                  <button onClick={() => setHistory([])} style={{ background: "none", border: "none", cursor: "pointer", color: "hsl(var(--muted-foreground))", padding: 2 }}>
                    <X style={{ width: 12, height: 12 }} />
                  </button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
                  {history.map((h, i) => (
                    <button
                      key={i}
                      onClick={() => setGeneratedImg(h.src)}
                      style={{ padding: 0, border: generatedImg === h.src ? "2px solid hsl(var(--primary))" : "1px solid rgba(255,255,255,0.08)", borderRadius: 8, overflow: "hidden", cursor: "pointer", background: "none" }}
                    >
                      <img src={h.src} alt={`History ${i}`} style={{ width: "100%", aspectRatio: "1/1", objectFit: "cover", display: "block" }} />
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
