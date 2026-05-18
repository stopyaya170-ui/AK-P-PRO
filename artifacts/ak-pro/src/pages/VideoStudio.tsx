import { AppLayout } from "@/components/layout/AppLayout";
import { motion, AnimatePresence } from "framer-motion";
import { Video, Play, Sparkles, Sun, Moon, Monitor, Loader2, Wand2, Download, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useGenerateOpenaiImage } from "@workspace/api-client-react";
import { useI18n } from "@/lib/i18n";

export default function VideoStudio() {
  const { t } = useI18n();
  const [prompt, setPrompt]           = useState("");
  const [style, setStyle]             = useState("flythrough");
  const [lighting, setLighting]       = useState("golden");
  const [frame, setFrame]             = useState<string | null>(null);
  const [frameHistory, setFrameHistory] = useState<string[]>([]);
  const generateImage = useGenerateOpenaiImage();

  const STYLES = [
    { id: "flythrough",   labelKey: "vs_style_flythrough" as const,   descKey: "vs_style_flythrough_desc" as const },
    { id: "daynight",     labelKey: "vs_style_daynight" as const,     descKey: "vs_style_daynight_desc" as const },
    { id: "social",       labelKey: "vs_style_social" as const,       descKey: "vs_style_social_desc" as const },
    { id: "presentation", labelKey: "vs_style_presentation" as const, descKey: "vs_style_presentation_desc" as const },
  ];

  const LIGHTING = [
    { id: "golden",   labelKey: "vs_golden" as const,  icon: Sun },
    { id: "night",    labelKey: "vs_night" as const,   icon: Moon },
    { id: "overcast", labelKey: "vs_overcast" as const, icon: Monitor },
    { id: "dramatic", labelKey: "vs_dramatic" as const, icon: Sparkles },
  ];

  const EXAMPLE_PROMPT_KEYS = [
    "vs_example_1" as const,
    "vs_example_2" as const,
    "vs_example_3" as const,
    "vs_example_4" as const,
  ];

  const FORMAT_TAGS = [
    { ratio: "16:9", labelKey: "vs_presentation" as const },
    { ratio: "9:16", labelKey: "vs_social" as const },
    { ratio: "1:1",  labelKey: "vs_portfolio" as const },
  ];

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    const s = STYLES.find(x => x.id === style);
    const l = LIGHTING.find(x => x.id === lighting);
    const enhanced = `Architectural visualization, ${t(s!.descKey)}, ${t(l!.labelKey)} lighting. ${prompt}. Photorealistic, cinematic, professional architectural render, 8K quality, dramatic composition.`;
    const r = await generateImage.mutateAsync({ data: { prompt: enhanced } });
    const dataUrl = `data:image/png;base64,${r.b64_json}`;
    setFrame(dataUrl);
    setFrameHistory(prev => [dataUrl, ...prev].slice(0, 6));
  };

  const handleReset = () => {
    setFrame(null);
    setPrompt("");
  };

  return (
    <AppLayout>
      <div className="ds-container" style={{ paddingTop: 40, paddingBottom: 40 }}>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 40 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                <div className="icon-box icon-box-md icon-box-glow">
                  <Video style={{ width: 18, height: 18, color: "hsl(var(--primary))" }} />
                </div>
                <h1 className="ds-h3">{t("vs_title")}</h1>
              </div>
              <p className="ds-body" style={{ color: "hsl(var(--muted-foreground))", paddingInlineStart: 52 }}>
                {t("vs_desc")}
              </p>
            </div>
            {frame && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: "flex", gap: 10 }}>
                <button onClick={handleReset} className="btn btn-outline btn-md" style={{ gap: 8 }}>
                  <RotateCcw style={{ width: 14, height: 14 }} /> {t("vs_new_render")}
                </button>
                <a
                  href={frame} download="ak-visualization.png"
                  className="btn btn-primary btn-md" style={{ gap: 8, display: "flex", alignItems: "center" }}
                >
                  <Download style={{ width: 14, height: 14 }} /> {t("vs_download")}
                </a>
              </motion.div>
            )}
          </div>
        </motion.div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 32 }}>

          {/* Controls */}
          <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} style={{ display: "flex", flexDirection: "column", gap: 24 }}>

            {/* Prompt */}
            <div>
              <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 8 }}>{t("vs_describe")}</p>
              <textarea
                value={prompt} onChange={e => setPrompt(e.target.value)}
                placeholder={t("vs_placeholder")}
                className="ds-textarea"
                rows={4}
              />
              {/* Example prompts */}
              <div style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 10 }}>
                {EXAMPLE_PROMPT_KEYS.map(key => (
                  <button
                    key={key}
                    onClick={() => setPrompt(t(key))}
                    className="ds-caption"
                    style={{
                      textAlign: "start", padding: "6px 10px", borderRadius: "8px",
                      border: "1px solid rgba(255,255,255,0.05)", background: "transparent",
                      color: "hsl(var(--muted-foreground))", cursor: "pointer",
                      transition: "all var(--dur-fast)", textTransform: "none", letterSpacing: 0, fontWeight: 400,
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(201,162,39,0.2)"; e.currentTarget.style.color = "hsl(var(--foreground))"; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "hsl(var(--muted-foreground))"; }}
                  >
                    {t(key)}
                  </button>
                ))}
              </div>
            </div>

            {/* Style */}
            <div>
              <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 12 }}>{t("vs_style")}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {STYLES.map(s => (
                  <button
                    key={s.id} onClick={() => setStyle(s.id)}
                    style={{
                      textAlign: "start", padding: "12px 16px", borderRadius: "var(--r-btn)",
                      background: style === s.id ? "rgba(201,162,39,0.08)" : "transparent",
                      border: style === s.id ? "1px solid rgba(201,162,39,0.3)" : "1px solid rgba(255,255,255,0.07)",
                      cursor: "pointer", transition: "all var(--dur-fast)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                      <div style={{ width: 7, height: 7, borderRadius: "50%", background: style === s.id ? "hsl(var(--primary))" : "rgba(255,255,255,0.2)" }} />
                      <span className="ds-small" style={{ fontWeight: 600, color: style === s.id ? "hsl(var(--primary))" : "hsl(var(--foreground))" }}>{t(s.labelKey)}</span>
                    </div>
                    <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", paddingInlineStart: 15, textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{t(s.descKey)}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Lighting */}
            <div>
              <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 12 }}>{t("vs_lighting")}</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {LIGHTING.map(l => (
                  <button
                    key={l.id} onClick={() => setLighting(l.id)}
                    className="btn btn-sm"
                    style={{
                      background: lighting === l.id ? "rgba(201,162,39,0.08)" : "transparent",
                      border: lighting === l.id ? "1px solid rgba(201,162,39,0.3)" : "1px solid rgba(255,255,255,0.07)",
                      color: lighting === l.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                      gap: 6, justifyContent: "flex-start", paddingInlineStart: 12,
                    }}
                  >
                    <l.icon style={{ width: 14, height: 14 }} />{t(l.labelKey)}
                  </button>
                ))}
              </div>
            </div>

            {/* Generate */}
            <button
              onClick={handleGenerate} disabled={!prompt.trim() || generateImage.isPending}
              className="btn btn-primary btn-lg" style={{ width: "100%" }}
            >
              {generateImage.isPending
                ? <><Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} /> {t("vs_generating")}</>
                : <><Wand2 style={{ width: 16, height: 16 }} /> {t("vs_generate")}</>
              }
            </button>
          </motion.div>

          {/* Preview */}
          <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div
              className="ds-card"
              style={{ aspectRatio: "16/9", position: "relative", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", padding: 0 }}
            >
              <AnimatePresence mode="wait">
                {frame ? (
                  <motion.div key="frame" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ position: "absolute", inset: 0 }}>
                    <img src={frame} alt="Generated visualization" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(6,13,26,0.5), transparent)" }} />

                    <div
                      style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0, transition: "opacity var(--dur-fast)" }}
                      className="hover:!opacity-100"
                    >
                      <div style={{ width: 64, height: 64, borderRadius: "50%", background: "rgba(201,162,39,0.15)", border: "2px solid hsl(var(--primary))", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 40px rgba(201,162,39,0.5)", backdropFilter: "blur(8px)" }}>
                        <Play style={{ width: 28, height: 28, color: "hsl(var(--primary))", marginInlineStart: 3 }} />
                      </div>
                    </div>

                    <div style={{ position: "absolute", bottom: 16, left: 20, right: 20, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                      <div>
                        <p className="ds-small" style={{ fontWeight: 600 }}>{t(STYLES.find(s => s.id === style)!.labelKey)}</p>
                        <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{t(LIGHTING.find(l => l.id === lighting)!.labelKey)}</p>
                      </div>
                      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: "hsl(var(--primary))", border: "1px solid rgba(201,162,39,0.3)", borderRadius: 6, padding: "3px 8px", background: "rgba(201,162,39,0.1)" }}>{t("vs_preview_frame")}</span>
                        <a
                          href={frame} download="ak-visualization.png"
                          onClick={e => e.stopPropagation()}
                          style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(6,13,26,0.7)", border: "1px solid rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "hsl(var(--foreground))", backdropFilter: "blur(8px)" }}
                        >
                          <Download style={{ width: 13, height: 13 }} />
                        </a>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: 32, textAlign: "center" }}
                  >
                    {generateImage.isPending ? (
                      <>
                        <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                          style={{ width: 48, height: 48, borderRadius: "50%", border: "2px solid rgba(201,162,39,0.2)", borderTopColor: "hsl(var(--primary))" }}
                        />
                        <p className="ds-body" style={{ color: "hsl(var(--muted-foreground))" }}>{t("vs_generating_frame")}</p>
                        <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))", opacity: 0.6 }}>{t("vs_generating_wait")}</p>
                      </>
                    ) : (
                      <>
                        <Video style={{ width: 56, height: 56, color: "rgba(255,255,255,0.08)" }} />
                        <div>
                          <p className="ds-body" style={{ fontWeight: 500, marginBottom: 6 }}>{t("vs_preview")}</p>
                          <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))" }}>{t("vs_preview_desc")}</p>
                        </div>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Format tags */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
              {FORMAT_TAGS.map(f => (
                <div key={f.ratio} className="ds-card" style={{ padding: "14px 16px", textAlign: "center" }}>
                  <Monitor style={{ width: 16, height: 16, color: "hsl(var(--muted-foreground))", margin: "0 auto 6px" }} />
                  <p className="ds-small" style={{ fontWeight: 600, marginBottom: 2 }}>{f.ratio}</p>
                  <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{t(f.labelKey)}</p>
                </div>
              ))}
            </div>

            {/* Frame history */}
            {frameHistory.length > 1 && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: "10px" }}>{t("vs_prev_renders")}</p>
                <div style={{ display: "flex", gap: "10px", overflowX: "auto" }}>
                  {frameHistory.slice(1).map((f, i) => (
                    <button
                      key={i}
                      onClick={() => setFrame(f)}
                      style={{ flexShrink: 0, width: 96, height: 60, borderRadius: "10px", overflow: "hidden", border: "1px solid rgba(255,255,255,0.08)", padding: 0, cursor: "pointer", transition: "border-color var(--dur-fast)" }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(201,162,39,0.4)"; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                    >
                      <img src={f} alt={`Previous render ${i + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>
    </AppLayout>
  );
}
