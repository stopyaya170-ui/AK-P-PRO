import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { Hexagon, Activity, Cpu, Layers, Video, ArrowRight, ScanLine, FileText, ChevronRight, Calculator, Code2, Zap, ClipboardList } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const FEATURE_ICONS = [Cpu, ScanLine, Video, Activity, Calculator, Zap, Code2, ClipboardList, FileText];
const FEATURE_HREFS  = ["/ai-tools", "/image-analyzer", "/video-studio", "/live-architect", "/structural", "/lisp-generator", "/cad-automation", "/boq", "/drawings"];
const STATS_VALUES = ["GPT-5", "< 1s", "12", "∞"];

const STEPS = ["01", "02", "03"];

export default function Home() {
  const { t } = useI18n();

  const FEATURES = [
    { icon: FEATURE_ICONS[0], titleKey: "feat_design_engine" as const,   descKey: "feat_design_engine_desc" as const,   href: FEATURE_HREFS[0] },
    { icon: FEATURE_ICONS[1], titleKey: "feat_image_analysis" as const,   descKey: "feat_image_analysis_desc" as const,   href: FEATURE_HREFS[1] },
    { icon: FEATURE_ICONS[2], titleKey: "feat_cinematic" as const,        descKey: "feat_cinematic_desc" as const,        href: FEATURE_HREFS[2] },
    { icon: FEATURE_ICONS[3], titleKey: "feat_voice" as const,            descKey: "feat_voice_desc" as const,            href: FEATURE_HREFS[3] },
    { icon: FEATURE_ICONS[4], titleKey: "feat_structural" as const,       descKey: "feat_structural_desc" as const,       href: FEATURE_HREFS[4] },
    { icon: FEATURE_ICONS[5], titleKey: "feat_lisp" as const,             descKey: "feat_lisp_desc" as const,             href: FEATURE_HREFS[5] },
    { icon: FEATURE_ICONS[6], titleKey: "feat_cad_auto" as const,         descKey: "feat_cad_auto_desc" as const,         href: FEATURE_HREFS[6] },
    { icon: FEATURE_ICONS[7], titleKey: "feat_boq" as const,              descKey: "feat_boq_desc" as const,              href: FEATURE_HREFS[7] },
    { icon: FEATURE_ICONS[8], titleKey: "feat_drawings" as const,         descKey: "feat_drawings_desc" as const,         href: FEATURE_HREFS[8] },
  ];

  const STAT_LABEL_KEYS = ["stat_ai_engine", "stat_response_time", "stat_modules", "stat_iterations"] as const;
  const STEP_KEYS = [
    { titleKey: "step1_title" as const, descKey: "step1_desc" as const },
    { titleKey: "step2_title" as const, descKey: "step2_desc" as const },
    { titleKey: "step3_title" as const, descKey: "step3_desc" as const },
  ];

  return (
    <AppLayout showNav={false}>
      {/* ── Hero ─────────────────────────────────────── */}
      <section className="relative min-h-[100dvh] flex items-center justify-center overflow-hidden">

        {/* Animated background */}
        <div className="absolute inset-0 z-0">
          <div
            className="absolute inset-0 opacity-20 animate-pulse"
            style={{
              backgroundImage: "linear-gradient(to right,#C9A22714 1px,transparent 1px),linear-gradient(to bottom,#C9A22714 1px,transparent 1px)",
              backgroundSize: "64px 64px",
              maskImage: "radial-gradient(ellipse 70% 60% at 50% 50%,#000 60%,transparent 100%)",
            }}
          />
          <div
            className="absolute rounded-full mix-blend-screen opacity-40 animate-pulse"
            style={{ width: "600px", height: "600px", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "radial-gradient(circle,rgba(201,162,39,0.25) 0%,transparent 70%)", filter: "blur(40px)", animationDuration: "8s" }}
          />
          <div
            className="absolute rounded-full mix-blend-screen opacity-30 animate-pulse"
            style={{ width: "500px", height: "500px", top: "30%", right: "15%", background: "radial-gradient(circle,rgba(0,255,255,0.15) 0%,transparent 70%)", filter: "blur(50px)", animationDuration: "11s" }}
          />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center text-center" style={{ maxWidth: "800px", padding: "80px 24px 40px" }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.75, filter: "blur(12px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className="icon-box icon-box-xl icon-box-glow-lg"
            style={{ marginBottom: "32px", boxShadow: "0 0 50px rgba(201,162,39,0.45)" }}
          >
            <Hexagon
              style={{ width: 32, height: 32, color: "hsl(var(--primary))", animation: "spin 12s linear infinite" }}
            />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="ds-h1 glow-text-primary"
            style={{
              fontSize: "clamp(48px, 8vw, 96px)",
              fontWeight: 900,
              letterSpacing: "-0.03em",
              textTransform: "uppercase",
              background: "linear-gradient(135deg, #fff 60%, rgba(255,255,255,0.4))",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              marginBottom: "24px",
            }}
          >
            AK P-PRO
            <span style={{ fontSize: "0.45em", verticalAlign: "super", WebkitTextFillColor: "hsl(var(--primary))", color: "hsl(var(--primary))" }}>™</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35 }}
            className="ds-body-lg"
            style={{ color: "hsl(var(--muted-foreground))", marginBottom: "48px", lineHeight: 1.6, fontWeight: 300, maxWidth: "540px" }}
          >
            {t("home_tagline")}<br />
            {t("home_subtitle")}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5 }}
            style={{ display: "flex", gap: "16px", flexWrap: "wrap", justifyContent: "center" }}
          >
            <Link href="/ai-tools" className="btn btn-primary btn-lg" style={{ minWidth: "200px" }}>
              <span>{t("home_enter_mc")}</span>
              <ArrowRight style={{ width: 20, height: 20 }} />
            </Link>
            <Link href="/live-architect" className="btn btn-ghost btn-lg" style={{ minWidth: "180px" }}>
              <Activity style={{ width: 18, height: 18 }} />
              <span>{t("home_live_arch")}</span>
            </Link>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 0.8 }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center"
          style={{ gap: "8px" }}
        >
          <span className="ds-caption" style={{ color: "hsl(var(--muted-foreground))" }}>{t("home_system_online")}</span>
          <div style={{ width: 1, height: 40, background: "linear-gradient(to bottom, hsl(var(--primary) / 0.5), transparent)" }} />
        </motion.div>
      </section>

      {/* ── Stats Strip ──────────────────────────────── */}
      <section
        style={{
          borderTop: "1px solid rgba(255,255,255,0.05)",
          borderBottom: "1px solid rgba(255,255,255,0.05)",
          background: "rgba(201,162,39,0.03)",
          padding: "32px 24px",
        }}
      >
        <div className="ds-container">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "24px" }}>
            {STAT_LABEL_KEYS.map((key, i) => (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                style={{ textAlign: "center" }}
              >
                <p style={{ fontSize: "clamp(28px, 4vw, 40px)", fontWeight: 900, color: "hsl(var(--primary))", lineHeight: 1, marginBottom: "6px", fontFamily: "monospace" }}>
                  {STATS_VALUES[i]}
                </p>
                <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))" }}>{t(key)}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features Grid ────────────────────────────── */}
      <section
        className="relative z-10"
        style={{
          padding: "80px 24px",
          background: "hsl(var(--background))",
        }}
      >
        <div className="ds-container">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            style={{ textAlign: "center", marginBottom: "64px" }}
          >
            <p className="ds-caption" style={{ color: "hsl(var(--primary))", marginBottom: "12px" }}>
              {t("home_capabilities")}
            </p>
            <h2 className="ds-h2" style={{ color: "hsl(var(--foreground))", marginBottom: "16px" }}>
              {t("home_everything")}
            </h2>
            <p className="ds-body" style={{ color: "hsl(var(--muted-foreground))", maxWidth: "480px", margin: "0 auto" }}>
              {t("home_ai_powered")}
            </p>
          </motion.div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "24px" }}>
            {FEATURES.map(({ icon: Icon, titleKey, descKey, href }, i) => (
              <motion.div
                key={titleKey}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.5, delay: i * 0.07 }}
              >
                <Link href={href}>
                  <div
                    className="ds-card ds-card-hover"
                    style={{ height: "100%", cursor: "pointer", position: "relative", overflow: "hidden" }}
                  >
                    <div style={{ position: "absolute", top: 0, right: 0, padding: "24px", opacity: 0.04, pointerEvents: "none" }}>
                      <Icon style={{ width: 96, height: 96, color: "hsl(var(--primary))" }} />
                    </div>

                    <div className="icon-box icon-box-md icon-box-glow" style={{ marginBottom: "24px" }}>
                      <Icon style={{ width: 20, height: 20, color: "hsl(var(--primary))" }} />
                    </div>

                    <h3
                      className="ds-h4"
                      style={{ color: "hsl(var(--foreground))", marginBottom: "12px", transition: "color var(--dur-fast)" }}
                    >
                      {t(titleKey)}
                    </h3>
                    <p className="ds-body" style={{ color: "hsl(var(--muted-foreground))", fontWeight: 300, marginBottom: "16px" }}>
                      {t(descKey)}
                    </p>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "hsl(var(--primary))" }}>
                      <span className="ds-caption" style={{ textTransform: "none", letterSpacing: 0, fontWeight: 600 }}>{t("home_open")}</span>
                      <ChevronRight style={{ width: 13, height: 13 }} />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────── */}
      <section
        style={{
          padding: "80px 24px",
          borderTop: "1px solid rgba(255,255,255,0.05)",
          background: "rgba(255,255,255,0.01)",
        }}
      >
        <div className="ds-container">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            style={{ textAlign: "center", marginBottom: "64px" }}
          >
            <p className="ds-caption" style={{ color: "hsl(var(--primary))", marginBottom: "12px" }}>Workflow</p>
            <h2 className="ds-h2" style={{ color: "hsl(var(--foreground))", marginBottom: "16px" }}>
              {t("home_how_it_works")}
            </h2>
            <p className="ds-body" style={{ color: "hsl(var(--muted-foreground))", maxWidth: "440px", margin: "0 auto" }}>
              {t("home_three_steps")}
            </p>
          </motion.div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "32px", position: "relative" }}>
            {/* Connector line */}
            <div style={{ position: "absolute", top: "36px", left: "calc(16.67% + 16px)", right: "calc(16.67% + 16px)", height: "1px", background: "linear-gradient(to right, transparent, rgba(201,162,39,0.3), rgba(201,162,39,0.3), transparent)", pointerEvents: "none" }} />

            {STEP_KEYS.map(({ titleKey, descKey }, i) => (
              <motion.div
                key={titleKey}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: i * 0.12 }}
                style={{ textAlign: "center", position: "relative" }}
              >
                <div
                  style={{
                    width: 72, height: 72, borderRadius: "50%", margin: "0 auto 24px",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    background: "rgba(201,162,39,0.08)", border: "1px solid rgba(201,162,39,0.25)",
                    boxShadow: "0 0 24px rgba(201,162,39,0.15)",
                    position: "relative", zIndex: 1,
                  }}
                >
                  <span style={{ fontSize: "20px", fontWeight: 900, color: "hsl(var(--primary))", fontFamily: "monospace" }}>{STEPS[i]}</span>
                </div>
                <h3 className="ds-h4" style={{ marginBottom: "12px" }}>{t(titleKey)}</h3>
                <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))", lineHeight: "var(--lh-body)", fontWeight: 300 }}>{t(descKey)}</p>
              </motion.div>
            ))}
          </div>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.3 }}
            style={{ textAlign: "center", marginTop: "64px" }}
          >
            <Link href="/ai-tools" className="btn btn-primary btn-lg" style={{ minWidth: "220px" }}>
              {t("home_start_designing")}
              <ArrowRight style={{ width: 20, height: 20 }} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────── */}
      <footer
        style={{
          borderTop: "1px solid rgba(255,255,255,0.05)",
          padding: "32px 24px",
          textAlign: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", marginBottom: "8px" }}>
          <div className="icon-box icon-box-sm icon-box-glow" style={{ width: 28, height: 28 }}>
            <Hexagon style={{ width: 14, height: 14, color: "hsl(var(--primary))" }} />
          </div>
          <span style={{ fontWeight: 700, letterSpacing: "0.12em", fontSize: "14px" }}>
            AK P-PRO<span style={{ color: "hsl(var(--primary))", fontSize: "9px", verticalAlign: "super" }}>™</span>
          </span>
        </div>
        <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>
          The AI-Powered Architectural Operating System
        </p>
      </footer>
    </AppLayout>
  );
}
