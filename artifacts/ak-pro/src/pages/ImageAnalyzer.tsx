import { AppLayout } from "@/components/layout/AppLayout";
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, ScanLine, Loader2, X, CheckCircle2, Lightbulb, Layers, Drill } from "lucide-react";
import { useAnalyzeOpenaiImage } from "@workspace/api-client-react";
import { useI18n } from "@/lib/i18n";

export default function ImageAnalyzer() {
  const { t } = useI18n();
  const [imageFile, setImageFile]     = useState<File | null>(null);
  const [preview, setPreview]         = useState<string | null>(null);
  const [base64, setBase64]           = useState<string | null>(null);
  const [question, setQuestion]       = useState("");
  const [isDragging, setIsDragging]   = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const analyze = useAnalyzeOpenaiImage();

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      const r = reader.result as string;
      setPreview(r);
      setBase64(r.split(",")[1]);
    };
    reader.readAsDataURL(file);
  };

  const result = analyze.data;

  return (
    <AppLayout>
      <div className="ds-container" style={{ paddingTop: 40, paddingBottom: 40 }}>

        {/* Page header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <div className="icon-box icon-box-md icon-box-glow">
              <ScanLine style={{ width: 18, height: 18, color: "hsl(var(--primary))" }} />
            </div>
            <h1 className="ds-h3">{t("ia_title")}</h1>
          </div>
          <p className="ds-body" style={{ color: "hsl(var(--muted-foreground))", paddingInlineStart: 52 }}>
            {t("ia_desc")}
          </p>
        </motion.div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32 }}>

          {/* Upload + controls */}
          <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Dropzone */}
            <div
              onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={e => { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); }}
              onClick={() => fileRef.current?.click()}
              style={{
                border: `2px dashed ${isDragging ? "rgba(201,162,39,0.6)" : "rgba(255,255,255,0.1)"}`,
                borderRadius: "var(--r-card)",
                height: preview ? 280 : 200,
                position: "relative",
                overflow: "hidden",
                cursor: "pointer",
                background: isDragging ? "rgba(201,162,39,0.05)" : "transparent",
                transition: "all var(--dur-fast)",
              }}
            >
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />

              {preview ? (
                <>
                  <img src={preview} alt="Upload preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(6,13,26,0.7), transparent)" }} />
                  <button
                    onClick={e => { e.stopPropagation(); setImageFile(null); setPreview(null); setBase64(null); analyze.reset(); }}
                    style={{ position: "absolute", top: 12, right: 12, width: 28, height: 28, borderRadius: 8, background: "rgba(6,13,26,0.7)", border: "1px solid rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "hsl(var(--muted-foreground))" }}
                  >
                    <X style={{ width: 14, height: 14 }} />
                  </button>
                  <div style={{ position: "absolute", bottom: 12, left: 16 }}>
                    <p className="ds-small" style={{ fontWeight: 600 }}>{imageFile?.name}</p>
                    <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0 }}>{(imageFile!.size / 1024).toFixed(0)} KB</p>
                  </div>
                </>
              ) : (
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
                  <div className="icon-box icon-box-lg icon-box-glow">
                    <Upload style={{ width: 22, height: 22, color: "hsl(var(--primary))" }} />
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <p className="ds-body" style={{ fontWeight: 500, marginBottom: 4 }}>{t("ia_drop")}</p>
                    <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))" }}>{t("ia_browse")}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Question */}
            <div>
              <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 8 }}>{t("ia_question")}</p>
              <input
                value={question} onChange={e => setQuestion(e.target.value)}
                placeholder={t("ia_question_ph")}
                className="ds-input"
              />
            </div>

            {/* Analyze button */}
            <button
              onClick={() => analyze.mutate({ data: { imageBase64: base64!, question: question || undefined } })}
              disabled={!base64 || analyze.isPending}
              className="btn btn-primary btn-lg"
              style={{ width: "100%" }}
            >
              {analyze.isPending
                ? <><Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} /> {t("ia_analyzing")}</>
                : t("ia_analyze")}
            </button>

            {/* Progress bar */}
            {analyze.isPending && (
              <div style={{ height: 3, borderRadius: 2, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                <motion.div
                  animate={{ x: ["-100%", "200%"] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                  style={{ height: "100%", width: "50%", background: "linear-gradient(to right, transparent, hsl(var(--primary)), transparent)", borderRadius: 2 }}
                />
              </div>
            )}
          </motion.div>

          {/* Results */}
          <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
            <AnimatePresence mode="wait">
              {!result && !analyze.isPending && (
                <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="ds-card"
                  style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 24px", textAlign: "center" }}
                >
                  <ScanLine style={{ width: 56, height: 56, color: "rgba(255,255,255,0.08)", marginBottom: 16 }} />
                  <p className="ds-body" style={{ color: "hsl(var(--muted-foreground))" }}>{t("ia_upload_desc")}</p>
                </motion.div>
              )}

              {analyze.isPending && (
                <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="ds-card"
                  style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 24px", textAlign: "center" }}
                >
                  <div style={{ position: "relative", marginBottom: 24 }}>
                    <div className="icon-box icon-box-xl icon-box-glow-lg">
                      <ScanLine style={{ width: 28, height: 28, color: "hsl(var(--primary))" }} />
                    </div>
                    <motion.div
                      animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      style={{ position: "absolute", inset: 0, border: "2px solid transparent", borderTopColor: "hsl(var(--primary))", borderRadius: "var(--r-card)" }}
                    />
                  </div>
                  <p className="ds-body" style={{ fontWeight: 500, marginBottom: 6 }}>{t("ia_analyzing_arch")}</p>
                  <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))" }}>{t("ia_detecting")}</p>
                </motion.div>
              )}

              {result && (
                <motion.div key="results" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  {/* Facade + Structural */}
                  <div className="ds-card">
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                      <Layers style={{ width: 16, height: 16, color: "hsl(var(--primary))" }} />
                      <p className="ds-caption" style={{ color: "hsl(var(--primary))" }}>{t("ia_facade_style")}</p>
                    </div>
                    <p className="ds-h4" style={{ marginBottom: 6 }}>{result.facadeStyle}</p>
                    <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))" }}>{t("ia_structural")} {result.structuralSystem}</p>
                  </div>

                  {/* Materials */}
                  <div className="ds-card">
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                      <Drill style={{ width: 16, height: 16, color: "hsl(var(--primary))" }} />
                      <p className="ds-caption" style={{ color: "hsl(var(--primary))" }}>{t("ia_materials")}</p>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {result.materials.map(m => (
                        <span key={m} className="ds-badge" style={{ background: "rgba(201,162,39,0.1)", border: "1px solid rgba(201,162,39,0.2)", color: "hsl(var(--primary))" }}>{m}</span>
                      ))}
                    </div>
                  </div>

                  {/* Insights */}
                  <div className="ds-card">
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                      <CheckCircle2 style={{ width: 16, height: 16, color: "hsl(var(--primary))" }} />
                      <p className="ds-caption" style={{ color: "hsl(var(--primary))" }}>{t("ia_analysis")}</p>
                    </div>
                    <p className="ds-body" style={{ lineHeight: "var(--lh-body)" }}>{result.insights}</p>
                  </div>

                  {/* Recommendations */}
                  <div className="ds-card">
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                      <Lightbulb style={{ width: 16, height: 16, color: "hsl(var(--primary))" }} />
                      <p className="ds-caption" style={{ color: "hsl(var(--primary))" }}>{t("ia_recommendations")}</p>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {result.recommendations.map((r, i) => (
                        <div key={i} style={{ display: "flex", gap: 10 }}>
                          <span className="ds-caption" style={{ color: "hsl(var(--primary))", flexShrink: 0, minWidth: 20, textTransform: "none", letterSpacing: 0 }}>0{i + 1}</span>
                          <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))", lineHeight: "var(--lh-body)" }}>{r}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </AppLayout>
  );
}
