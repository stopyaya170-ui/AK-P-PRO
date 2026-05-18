import { AppLayout } from "@/components/layout/AppLayout";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, Mic, Globe, Bot, Palette, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n";

const THEMES = [
  { id: "dark",     swatches: ["#060D1A", "#C9A227", "#0EA5E9"] },
  { id: "midnight", swatches: ["#0A0A0F", "#C9A227", "#8B5CF6"] },
  { id: "carbon",   swatches: ["#111111", "#C9A227", "#22C55E"] },
];

export default function Settings() {
  const { t, lang, setLang } = useI18n();

  const SECTIONS = [
    { id: "voice",      labelKey: "set_voice" as const,      icon: Mic },
    { id: "language",   labelKey: "set_language" as const,   icon: Globe },
    { id: "ai",         labelKey: "set_ai" as const,         icon: Bot },
    { id: "appearance", labelKey: "set_appearance" as const, icon: Palette },
  ];

  const VOICES = [
    { id: "alloy", label: "Alloy", descKey: "voice_alloy_desc" as const },
    { id: "echo",  label: "Echo",  descKey: "voice_echo_desc" as const },
    { id: "fable", label: "Fable", descKey: "voice_fable_desc" as const },
    { id: "nova",  label: "Nova",  descKey: "voice_nova_desc" as const },
  ];

  const PERSONALITIES = [
    { id: "architect",  labelKey: "pers_architect" as const,  descKey: "pers_architect_desc" as const },
    { id: "creative",   labelKey: "pers_creative" as const,   descKey: "pers_creative_desc" as const },
    { id: "consultant", labelKey: "pers_consultant" as const, descKey: "pers_consultant_desc" as const },
    { id: "mentor",     labelKey: "pers_mentor" as const,     descKey: "pers_mentor_desc" as const },
  ];

  const LANGUAGES = [
    { id: "ar" as Lang, labelKey: "lang_ar" as const, nativeKey: "lang_ar_native" as const },
    { id: "en" as Lang, labelKey: "lang_en" as const, nativeKey: "lang_en_native" as const },
  ];

  const [section, setSection]       = useState("voice");
  const [voice, setVoice]           = useState("alloy");
  const [personality, setPersonality] = useState("architect");
  const [theme, setTheme]           = useState("dark");
  const [micLevel, setMicLevel]     = useState(70);
  const [notifications, setNotifications] = useState(true);

  return (
    <AppLayout>
      <div className="ds-container" style={{ paddingTop: 40, paddingBottom: 40 }}>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <div className="icon-box icon-box-md icon-box-glow">
              <SettingsIcon style={{ width: 18, height: 18, color: "hsl(var(--primary))" }} />
            </div>
            <h1 className="ds-h3">{t("set_title")}</h1>
          </div>
          <p className="ds-body" style={{ color: "hsl(var(--muted-foreground))", paddingInlineStart: 52 }}>
            {t("set_desc")}
          </p>
        </motion.div>

        <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 32 }}>

          {/* Sidebar nav */}
          <motion.nav initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
            style={{ display: "flex", flexDirection: "column", gap: 4 }}
          >
            {SECTIONS.map(s => (
              <button
                key={s.id} onClick={() => setSection(s.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 10, padding: "10px 14px",
                  borderRadius: "var(--r-btn)", cursor: "pointer",
                  background: section === s.id ? "rgba(201,162,39,0.08)" : "transparent",
                  border: section === s.id ? "1px solid rgba(201,162,39,0.25)" : "1px solid transparent",
                  color: section === s.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                  transition: "all var(--dur-fast)", textAlign: "start",
                  fontWeight: section === s.id ? 600 : 400,
                  fontSize: "var(--text-small)",
                }}
              >
                <s.icon style={{ width: 16, height: 16, flexShrink: 0 }} />
                <span style={{ flex: 1 }}>{t(s.labelKey)}</span>
                <ChevronRight style={{ width: 13, height: 13, opacity: section === s.id ? 1 : 0, transition: "opacity var(--dur-fast)" }} />
              </button>
            ))}
          </motion.nav>

          {/* Content */}
          <motion.div
            key={section} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            style={{ display: "flex", flexDirection: "column", gap: 24 }}
          >
            {/* ── Voice ── */}
            {section === "voice" && (
              <>
                <SettingsSection title={t("set_ai_voice")} desc={t("set_ai_voice_desc")}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    {VOICES.map(v => (
                      <OptionCard
                        key={v.id} active={voice === v.id}
                        title={v.label} desc={t(v.descKey)}
                        onClick={() => setVoice(v.id)}
                      />
                    ))}
                  </div>
                </SettingsSection>

                <SettingsSection title={t("set_mic")} desc={`${micLevel}%`}>
                  <input
                    type="range" min={0} max={100} value={micLevel}
                    onChange={e => setMicLevel(Number(e.target.value))}
                    style={{ width: "100%", accentColor: "hsl(var(--primary))" }}
                  />
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                    <span className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0 }}>{t("set_low")}</span>
                    <span className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0 }}>{t("set_high")}</span>
                  </div>
                </SettingsSection>

                <SettingsSection title={t("set_notifications")}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                      <p className="ds-body" style={{ fontWeight: 500, marginBottom: 4 }}>{t("set_session_notifs")}</p>
                      <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))" }}>{t("set_session_notifs_desc")}</p>
                    </div>
                    <button
                      onClick={() => setNotifications(!notifications)}
                      style={{
                        width: 48, height: 26, borderRadius: 13, position: "relative",
                        background: notifications ? "hsl(var(--primary))" : "rgba(255,255,255,0.1)",
                        border: "none", cursor: "pointer",
                        transition: "background var(--dur-fast)",
                        boxShadow: notifications ? "0 0 12px rgba(201,162,39,0.4)" : "none",
                      }}
                    >
                      <div style={{
                        position: "absolute", top: 3, width: 20, height: 20, borderRadius: "50%",
                        background: "#fff", transition: "left var(--dur-fast)",
                        left: notifications ? 25 : 3,
                      }} />
                    </button>
                  </div>
                </SettingsSection>
              </>
            )}

            {/* ── Language ── */}
            {section === "language" && (
              <SettingsSection title={t("set_lang_title")} desc={t("set_lang_desc")}>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {LANGUAGES.map(l => (
                    <button
                      key={l.id} onClick={() => setLang(l.id)}
                      style={{
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        padding: "14px 18px", borderRadius: "var(--r-btn)", cursor: "pointer",
                        background: lang === l.id ? "rgba(201,162,39,0.08)" : "transparent",
                        border: lang === l.id ? "1px solid rgba(201,162,39,0.3)" : "1px solid rgba(255,255,255,0.07)",
                        transition: "all var(--dur-fast)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: lang === l.id ? "hsl(var(--primary))" : "rgba(255,255,255,0.2)" }} />
                        <span className="ds-body" style={{ fontWeight: 500, color: lang === l.id ? "hsl(var(--primary))" : "hsl(var(--foreground))" }}>{t(l.labelKey)}</span>
                      </div>
                      <span className="ds-body" style={{ color: "hsl(var(--muted-foreground))" }}>{t(l.nativeKey)}</span>
                    </button>
                  ))}
                </div>
              </SettingsSection>
            )}

            {/* ── AI Personality ── */}
            {section === "ai" && (
              <SettingsSection title={t("set_personality")} desc={t("set_personality_desc")}>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {PERSONALITIES.map(p => (
                    <OptionCard key={p.id} active={personality === p.id} title={t(p.labelKey)} desc={t(p.descKey)} onClick={() => setPersonality(p.id)} />
                  ))}
                </div>
              </SettingsSection>
            )}

            {/* ── Appearance ── */}
            {section === "appearance" && (
              <>
                <SettingsSection title={t("set_theme")}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
                    {THEMES.map(th => (
                      <button
                        key={th.id} onClick={() => setTheme(th.id)}
                        style={{
                          padding: "16px 12px", borderRadius: "var(--r-card)", textAlign: "center", cursor: "pointer",
                          background: theme === th.id ? "rgba(201,162,39,0.06)" : "transparent",
                          border: theme === th.id ? "1px solid rgba(201,162,39,0.35)" : "1px solid rgba(255,255,255,0.07)",
                          transition: "all var(--dur-fast)",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "center", gap: 5, marginBottom: 10 }}>
                          {th.swatches.map(c => (
                            <div key={c} style={{ width: 18, height: 18, borderRadius: "50%", background: c, border: "1px solid rgba(255,255,255,0.1)" }} />
                          ))}
                        </div>
                        <span className="ds-small" style={{ fontWeight: 600, color: theme === th.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))" }}>
                          {t((`theme_${th.id}`) as Parameters<typeof t>[0])}
                        </span>
                      </button>
                    ))}
                  </div>
                </SettingsSection>

                <SettingsSection title={t("set_about")}>
                  {[
                    { labelKey: "set_version" as const,     value: "1.0.0" },
                    { labelKey: "set_ai_model" as const,    value: "GPT-5.4" },
                    { labelKey: "set_voice_model" as const, value: "GPT-Audio" },
                    { labelKey: "set_image_model" as const, value: "GPT-Image-1" },
                  ].map(item => (
                    <div key={item.labelKey} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                      <span className="ds-body" style={{ color: "hsl(var(--muted-foreground))" }}>{t(item.labelKey)}</span>
                      <span className="ds-small" style={{ fontFamily: "monospace", fontWeight: 600 }}>{item.value}</span>
                    </div>
                  ))}
                </SettingsSection>
              </>
            )}
          </motion.div>
        </div>
      </div>
    </AppLayout>
  );
}

/* ── Sub-components ── */

function SettingsSection({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="ds-card" style={{ padding: "28px 28px" }}>
      <h3 className="ds-h4" style={{ marginBottom: desc ? 6 : 20 }}>{title}</h3>
      {desc && <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 20 }}>{desc}</p>}
      {children}
    </div>
  );
}

function OptionCard({ active, title, desc, onClick }: { active: boolean; title: string; desc: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        textAlign: "start", padding: "14px 16px", borderRadius: "var(--r-btn)", cursor: "pointer",
        background: active ? "rgba(201,162,39,0.08)" : "transparent",
        border: active ? "1px solid rgba(201,162,39,0.3)" : "1px solid rgba(255,255,255,0.07)",
        transition: "all var(--dur-fast)", display: "block", width: "100%",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
        <div style={{ width: 7, height: 7, borderRadius: "50%", background: active ? "hsl(var(--primary))" : "rgba(255,255,255,0.2)", transition: "background var(--dur-fast)" }} />
        <span className="ds-small" style={{ fontWeight: 600, color: active ? "hsl(var(--primary))" : "hsl(var(--foreground))" }}>{title}</span>
      </div>
      <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", paddingInlineStart: 15, textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{desc}</p>
    </button>
  );
}
