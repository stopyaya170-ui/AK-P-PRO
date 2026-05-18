import { AppLayout } from "@/components/layout/AppLayout";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Bot, User, Sparkles, Loader2, ChevronRight, RotateCcw } from "lucide-react";
import { useCreateOpenaiConversation } from "@workspace/api-client-react";
import { useI18n } from "@/lib/i18n";

interface Msg { role: "user" | "assistant"; content: string; }

export default function LiveArchitect() {
  const { t, isRTL } = useI18n();

  const DESIGN_MODES = [
    { id: "facade",      emoji: "🏢", titleKey: "dm_facade" as const,     descKey: "dm_facade_desc" as const },
    { id: "space",       emoji: "📐", titleKey: "dm_space" as const,       descKey: "dm_space_desc" as const },
    { id: "material",    emoji: "🧱", titleKey: "dm_material" as const,    descKey: "dm_material_desc" as const },
    { id: "engineering", emoji: "⚙️", titleKey: "dm_engineering" as const, descKey: "dm_engineering_desc" as const },
  ];

  const SUGGESTED_KEYS: Record<string, [string, string, string]> = {
    facade:      ["sp_facade_1",  "sp_facade_2",  "sp_facade_3"],
    space:       ["sp_space_1",   "sp_space_2",   "sp_space_3"],
    material:    ["sp_material_1","sp_material_2","sp_material_3"],
    engineering: ["sp_eng_1",     "sp_eng_2",     "sp_eng_3"],
  };

  const [convId, setConvId]         = useState<number | null>(null);
  const [input, setInput]           = useState("");
  const [isStreaming, setStreaming]  = useState(false);
  const [streamTxt, setStreamTxt]   = useState("");
  const [mode, setMode]             = useState("facade");
  const [morphPhase, setMorphPhase] = useState(0);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "assistant", content: t("la_greeting") },
  ]);
  const bottomRef = useRef<HTMLDivElement>(null);
  const createConv = useCreateOpenaiConversation();

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, streamTxt]);

  useEffect(() => {
    const iv = setInterval(() => setMorphPhase(p => (p + 1) % 4), 3200);
    return () => clearInterval(iv);
  }, []);

  const getOrCreateConv = async () => {
    if (convId) return convId;
    const c = await createConv.mutateAsync({ data: { title: "Live Architect Session" } });
    setConvId(c.id);
    return c.id;
  };

  const send = async (text: string) => {
    if (!text.trim() || isStreaming) return;
    setInput("");
    setMsgs(p => [...p, { role: "user", content: text }]);
    setStreaming(true);
    setStreamTxt("");
    const id = await getOrCreateConv();
    const modeLabel = t(DESIGN_MODES.find(m => m.id === mode)?.titleKey ?? "dm_facade");
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/openai/conversations/${id}/messages`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: `[Live Architect Mode — ${modeLabel}]\n\n${text}` }),
      });
      const reader = res.body!.getReader();
      const dec = new TextDecoder();
      let full = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        for (const line of dec.decode(value).split("\n")) {
          if (!line.startsWith("data: ")) continue;
          try {
            const d = JSON.parse(line.slice(6));
            if (d.content) { full += d.content; setStreamTxt(full); }
            if (d.done) setMsgs(p => [...p, { role: "assistant", content: full }]);
          } catch {}
        }
      }
    } finally { setStreaming(false); setStreamTxt(""); }
  };

  const resetSession = () => {
    setConvId(null);
    setMsgs([{ role: "assistant", content: t("la_greeting") }]);
  };

  const shapes = [
    "polygon(50% 0%,100% 25%,100% 75%,50% 100%,0% 75%,0% 25%)",
    "polygon(30% 0%,70% 0%,100% 30%,100% 70%,70% 100%,30% 100%,0% 70%,0% 30%)",
    "polygon(50% 0%,80% 20%,100% 50%,80% 80%,50% 100%,20% 80%,0% 50%,20% 20%)",
    "polygon(20% 0%,80% 0%,100% 20%,100% 80%,80% 100%,20% 100%,0% 80%,0% 20%)",
  ];

  const currentMode = DESIGN_MODES.find(m => m.id === mode)!;

  return (
    <AppLayout>
      <div style={{ display: "flex", height: "calc(100vh - var(--navbar-h))", overflow: "hidden" }}>

        {/* Background */}
        <div className="absolute inset-0 pointer-events-none" style={{ overflow: "hidden", zIndex: 0 }}>
          <motion.div
            animate={{ clipPath: shapes[morphPhase] }}
            transition={{ duration: 3.2, ease: "easeInOut" }}
            style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: 500, height: 500, background: "radial-gradient(circle,rgba(201,162,39,0.04) 0%,transparent 70%)", opacity: 0.6 }}
          />
          <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(255,255,255,0.015) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.015) 1px,transparent 1px)", backgroundSize: "56px 56px" }} />
        </div>

        {/* Left info panel */}
        <motion.aside
          initial={{ x: isRTL ? 16 : -16, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="glass-panel"
          style={{
            width: 260, flexShrink: 0, display: "flex", flexDirection: "column",
            borderInlineEnd: "1px solid rgba(255,255,255,0.06)",
            zIndex: 10, padding: "24px"
          }}
        >
          {/* Identity */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
            <div className="icon-box icon-box-md icon-box-glow-md">
              <Sparkles style={{ width: 18, height: 18, color: "hsl(var(--primary))" }} />
            </div>
            <div>
              <p className="ds-body" style={{ fontWeight: 700 }}>{t("la_title")}</p>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: 2 }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#4ade80", animation: "pulse 2s infinite" }} />
                <span className="ds-caption" style={{ color: "#4ade80", textTransform: "none", letterSpacing: 0 }}>{t("la_active")}</span>
              </div>
            </div>
          </div>

          <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))", lineHeight: "var(--lh-body)", marginBottom: "24px" }}>
            {t("la_desc")}
          </p>

          {/* Design modes */}
          <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: "10px" }}>{t("la_design_mode")}</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "5px", marginBottom: "24px" }}>
            {DESIGN_MODES.map(m => (
              <button
                key={m.id} onClick={() => setMode(m.id)}
                className="ds-small"
                style={{
                  padding: "10px 12px", borderRadius: "10px", textAlign: "start", cursor: "pointer",
                  background: mode === m.id ? "rgba(201,162,39,0.08)" : "transparent",
                  border: mode === m.id ? "1px solid rgba(201,162,39,0.25)" : "1px solid rgba(255,255,255,0.05)",
                  transition: "all var(--dur-fast)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "2px" }}>
                  <span style={{ fontSize: "14px" }}>{m.emoji}</span>
                  <span style={{ fontWeight: 600, color: mode === m.id ? "hsl(var(--primary))" : "hsl(var(--foreground))" }}>{t(m.titleKey)}</span>
                </div>
                <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", paddingInlineStart: "22px", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{t(m.descKey)}</p>
              </button>
            ))}
          </div>

          {/* Suggested prompts */}
          <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: "10px" }}>{t("la_try_these")}</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "5px", flex: 1, overflowY: "auto" }}>
            <AnimatePresence>
              {(SUGGESTED_KEYS[mode] ?? []).map((key, i) => (
                <motion.button
                  key={`${mode}-${i}`}
                  initial={{ opacity: 0, x: isRTL ? 8 : -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: isRTL ? 8 : -8 }}
                  transition={{ delay: i * 0.06 }}
                  onClick={() => send(t(key as Parameters<typeof t>[0]))}
                  disabled={isStreaming}
                  className="ds-caption"
                  style={{
                    textAlign: "start", padding: "8px 10px", borderRadius: "8px",
                    border: "1px solid rgba(255,255,255,0.05)", background: "transparent",
                    color: "hsl(var(--muted-foreground))", cursor: "pointer",
                    display: "flex", alignItems: "flex-start", gap: "7px",
                    transition: "all var(--dur-fast)", textTransform: "none", letterSpacing: 0, fontWeight: 400,
                    lineHeight: "var(--lh-body)",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(201,162,39,0.2)"; e.currentTarget.style.color = "hsl(var(--foreground))"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "hsl(var(--muted-foreground))"; }}
                >
                  <ChevronRight style={{ width: 11, height: 11, color: "hsl(var(--primary))", flexShrink: 0, marginTop: "2px", transform: isRTL ? "rotate(180deg)" : undefined }} />
                  {t(key as Parameters<typeof t>[0])}
                </motion.button>
              ))}
            </AnimatePresence>
          </div>

          {/* Stats */}
          <div style={{ marginTop: "16px", padding: "14px", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
              <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))" }}>{t("la_session")}</p>
              <button onClick={resetSession} className="btn btn-ghost" style={{ padding: "2px 6px", height: "auto", fontSize: "10px", gap: "4px" }}>
                <RotateCcw style={{ width: 10, height: 10 }} /> {t("la_reset")}
              </button>
            </div>
            {[
              { labelKey: "la_messages" as const, val: msgs.length },
              { labelKey: "la_mode_label" as const, val: t(currentMode.titleKey).split(" ")[0] },
            ].map(({ labelKey, val }) => (
              <div key={labelKey} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                <span className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0 }}>{t(labelKey)}</span>
                <span className="ds-small" style={{ color: "hsl(var(--primary))", fontWeight: 600 }}>{val}</span>
              </div>
            ))}
          </div>
        </motion.aside>

        {/* Chat area */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", zIndex: 10 }}>
          {/* Messages */}
          <div style={{ flex: 1, overflowY: "auto", padding: "32px" }} className="space-y-5">
            <AnimatePresence initial={false}>
              {msgs.map((m, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  style={{ display: "flex", gap: "14px", flexDirection: m.role === "user" ? "row-reverse" : "row", maxWidth: "760px", marginInlineStart: m.role === "user" ? "auto" : 0 }}
                >
                  <div className={m.role === "assistant" ? "icon-box icon-box-md icon-box-glow" : ""} style={m.role !== "assistant" ? { width: 40, height: 40, borderRadius: 12, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.09)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } : { flexShrink: 0 }}>
                    {m.role === "assistant" ? <Bot style={{ width: 18, height: 18, color: "hsl(var(--primary))" }} /> : <User style={{ width: 18, height: 18, color: "hsl(var(--muted-foreground))" }} />}
                  </div>
                  <div
                    className="ds-body"
                    style={{
                      flex: 1, padding: "16px 20px",
                      borderRadius: m.role === "assistant" ? "4px 20px 20px 20px" : "20px 4px 20px 20px",
                      background: m.role === "user" ? "rgba(201,162,39,0.08)" : "rgba(255,255,255,0.04)",
                      border: m.role === "user" ? "1px solid rgba(201,162,39,0.18)" : "1px solid rgba(255,255,255,0.07)",
                      whiteSpace: "pre-wrap", lineHeight: "var(--lh-body)",
                    }}
                  >
                    {m.content}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {isStreaming && streamTxt && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ display: "flex", gap: "14px", maxWidth: "760px" }}>
                <div className="icon-box icon-box-md icon-box-glow-md" style={{ flexShrink: 0, animation: "pulse 1s infinite" }}>
                  <Bot style={{ width: 18, height: 18, color: "hsl(var(--primary))" }} />
                </div>
                <div className="ds-body" style={{ flex: 1, padding: "16px 20px", borderRadius: "4px 20px 20px 20px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", whiteSpace: "pre-wrap", lineHeight: "var(--lh-body)" }}>
                  {streamTxt}<span style={{ display: "inline-block", width: 6, height: 16, background: "hsl(var(--primary) / 0.7)", marginInlineStart: 2, borderRadius: 2, animation: "pulse 0.8s infinite" }} />
                </div>
              </motion.div>
            )}

            {isStreaming && !streamTxt && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: "flex", gap: "14px" }}>
                <div className="icon-box icon-box-md" style={{ flexShrink: 0 }}>
                  <Loader2 style={{ width: 18, height: 18, color: "hsl(var(--primary))", animation: "spin 1s linear infinite" }} />
                </div>
                <div style={{ padding: "14px 18px", borderRadius: "4px 20px 20px 20px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 7, alignItems: "center" }}>
                  {[0, 1, 2].map(i => (
                    <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: "hsl(var(--primary) / 0.6)", animation: `bounce 1s ${i * 0.14}s infinite` }} />
                  ))}
                </div>
              </motion.div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Mode indicator */}
          <div style={{ padding: "8px 32px 0", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "13px" }}>{currentMode.emoji}</span>
            <span className="ds-caption" style={{ color: "hsl(var(--primary))", textTransform: "none", letterSpacing: 0, fontWeight: 600 }}>{t(currentMode.titleKey)} Mode</span>
          </div>

          {/* Input */}
          <div className="glass-panel" style={{ padding: "16px 32px 20px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ display: "flex", gap: "12px", alignItems: "flex-end", maxWidth: "760px", margin: "0 auto" }}>
              <textarea
                value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
                placeholder={t("la_placeholder")}
                className="ds-textarea"
                rows={1}
                style={{ flex: 1, minHeight: 48, maxHeight: 140 }}
              />
              <button
                onClick={() => send(input)} disabled={!input.trim() || isStreaming}
                className="btn btn-primary btn-md"
                style={{ flexShrink: 0, width: 48, height: 48, padding: 0, justifyContent: "center" }}
              >
                <Send style={{ width: 16, height: 16, transform: isRTL ? "rotate(180deg)" : undefined }} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
