import { AppLayout } from "@/components/layout/AppLayout";
import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic, Send, Plus, Trash2, Phone, PhoneOff, MessageSquare,
  Image, BarChart3, FileText, ChevronRight, Bot, User, Loader2, X, MicOff,
  Download, Copy, Check, ExternalLink, Hash, Package, DollarSign, ChevronDown,
  Sparkles, Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";
import {
  useListOpenaiConversations,
  useCreateOpenaiConversation,
  useGetOpenaiConversation,
  useDeleteOpenaiConversation,
  useGenerateOpenaiImage,
  getListOpenaiConversationsQueryKey,
  getGetOpenaiConversationQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useVoiceRecorder, useVoiceStream } from "@workspace/integrations-openai-ai-react/audio";
import { useI18n } from "@/lib/i18n";

interface Msg { role: "user" | "assistant"; content: string; id?: number; }

interface BOQItem {
  no: string;
  description: string;
  unit: string;
  qty: string;
  rate: string;
  total: string;
}

function parseBOQ(text: string): BOQItem[] {
  const lines = text.split("\n").filter(l => l.trim());
  const items: BOQItem[] = [];
  for (const line of lines) {
    const cols = line.split(/\t|\|/).map(c => c.trim()).filter(Boolean);
    if (cols.length >= 4) {
      items.push({
        no:          cols[0] ?? "",
        description: cols[1] ?? "",
        unit:        cols[2] ?? "",
        qty:         cols[3] ?? "",
        rate:        cols[4] ?? "",
        total:       cols[5] ?? "",
      });
    } else if (cols.length >= 2 && /\d/.test(line)) {
      items.push({
        no:          items.length + 1 + "",
        description: cols[0] ?? "",
        unit:        cols[1] ?? "m²",
        qty:         cols[2] ?? "-",
        rate:        cols[3] ?? "-",
        total:       cols[4] ?? "-",
      });
    }
  }
  return items.slice(0, 30);
}

type ChatModel = "gpt" | "gemini" | "deepseek";

const CHAT_MODELS: Array<{ id: ChatModel; name: string; badge: string; color: string; endpoint: string }> = [
  { id: "gpt",      name: "GPT-5.4",           badge: "OpenAI",   color: "#10a37f", endpoint: "openai" },
  { id: "gemini",   name: "Gemini 3.1 Pro",    badge: "Google",   color: "#4285F4", endpoint: "gemini" },
  { id: "deepseek", name: "DeepSeek V4 Pro",   badge: "DeepSeek", color: "#8B5CF6", endpoint: "openrouter" },
];

export default function AiTools() {
  const { t, isRTL } = useI18n();
  const qc = useQueryClient();
  const [activeId, setActiveId]       = useState<number | null>(null);
  const [inputText, setInputText]     = useState("");
  const [isStreaming, setIsStreaming]  = useState(false);
  const [streamContent, setStreamContent] = useState("");
  const [activeTab, setActiveTab]     = useState("chat");
  const [generatedImg, setGeneratedImg] = useState<string | null>(null);
  const [imgPrompt, setImgPrompt]     = useState("");
  const [showCall, setShowCall]       = useState(false);
  const [callActive, setCallActive]   = useState(false);
  const [voiceText, setVoiceText]     = useState("");
  const [boqRaw, setBoqRaw]           = useState("");
  const [copied, setCopied]           = useState(false);
  const [chatModel, setChatModel]     = useState<ChatModel>("gpt");
  const [showModelPicker, setShowModelPicker] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const TABS = [
    { id: "chat",     labelKey: "chat",    icon: MessageSquare },
    { id: "image",    labelKey: "ai_design_gen", icon: Image },
    { id: "boq",      labelKey: "ai_boq",  icon: BarChart3 },
    { id: "drawings", labelKey: "nav_drawings", icon: FileText },
  ] as const;

  const QUICK_ACTIONS = [
    { labelKey: "qa1" as const, promptKey: "qa1_prompt" as const },
    { labelKey: "qa2" as const, promptKey: "qa2_prompt" as const },
    { labelKey: "qa3" as const, promptKey: "qa3_prompt" as const },
    { labelKey: "qa4" as const, promptKey: "qa4_prompt" as const },
    { labelKey: "qa5" as const, promptKey: "qa5_prompt" as const },
  ];

  const { data: convs }    = useListOpenaiConversations();
  const { data: conv }     = useGetOpenaiConversation(activeId!, { query: { enabled: !!activeId, queryKey: getGetOpenaiConversationQueryKey(activeId!) } });
  const createConv         = useCreateOpenaiConversation();
  const deleteConv         = useDeleteOpenaiConversation();
  const generateImage      = useGenerateOpenaiImage();
  const workletPath        = import.meta.env.BASE_URL + "audio-playback-worklet.js";
  const { state: recState, startRecording, stopRecording } = useVoiceRecorder();
  const voiceStream        = useVoiceStream({ workletPath, onTranscript: (_, f) => setVoiceText(f) });

  const msgs = (conv?.messages ?? []) as Msg[];

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, streamContent]);

  const newSession = async () => {
    const c = await createConv.mutateAsync({ data: { title: `Session ${new Date().toLocaleDateString()}` } });
    setActiveId(c.id);
    qc.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
    return c.id;
  };

  const deleteSession = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteConv.mutateAsync({ id });
    if (activeId === id) setActiveId(null);
    qc.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
  };

  const currentChatModel = CHAT_MODELS.find(m => m.id === chatModel)!;

  const sendMessage = useCallback(async (text?: string, sessionId?: number) => {
    const msgText = text ?? inputText;
    const sid = sessionId ?? activeId;
    if (!msgText.trim() || !sid || isStreaming) return;
    setInputText("");
    setIsStreaming(true);
    setStreamContent("");
    const isBOQ = /boq|كميات|quantities|materials|cost|bill of/i.test(msgText);
    const endpoint = CHAT_MODELS.find(m => m.id === chatModel)?.endpoint ?? "openai";
    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/${endpoint}/conversations/${sid}/messages`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: msgText }),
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
            if (d.content) { full += d.content; setStreamContent(full); }
            if (d.done && isBOQ) { setBoqRaw(full); setActiveTab("boq"); }
          } catch {}
        }
      }
      qc.invalidateQueries({ queryKey: getGetOpenaiConversationQueryKey(sid) });
    } finally { setIsStreaming(false); setStreamContent(""); }
  }, [inputText, activeId, isStreaming, qc]);

  const handleQuickAction = async (prompt: string) => {
    let sid = activeId;
    if (!sid) { sid = await newSession(); }
    await sendMessage(prompt, sid);
  };

  const openCall = async () => {
    if (!activeId) {
      const c = await createConv.mutateAsync({ data: { title: "Voice Session" } });
      setActiveId(c.id);
      qc.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
    }
    setShowCall(true);
  };

  const acceptCall = async () => { setCallActive(true); await startRecording(); };
  const endCall = async () => {
    if (recState === "recording") {
      const blob = await stopRecording();
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      await voiceStream.streamVoiceResponse(`${base}/api/openai/conversations/${activeId}/voice-messages`, blob);
      qc.invalidateQueries({ queryKey: getGetOpenaiConversationQueryKey(activeId!) });
    }
    setCallActive(false); setShowCall(false); setVoiceText("");
  };

  const genImage = async () => {
    if (!imgPrompt.trim()) return;
    const r = await generateImage.mutateAsync({ data: { prompt: imgPrompt } });
    setGeneratedImg(`data:image/png;base64,${r.b64_json}`);
  };

  const copyBOQ = () => {
    navigator.clipboard.writeText(boqRaw);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const boqItems = boqRaw ? parseBOQ(boqRaw) : [];

  return (
    <AppLayout>
      <div style={{ display: "flex", height: "calc(100vh - var(--navbar-h))", overflow: "hidden" }}>

        {/* ── Left sidebar ───────────────────────── */}
        <motion.aside
          initial={{ x: isRTL ? 16 : -16, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="glass-panel"
          style={{ width: 240, flexShrink: 0, display: "flex", flexDirection: "column", borderInlineEnd: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div style={{ padding: "16px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <button
              onClick={() => newSession()} disabled={createConv.isPending}
              className="btn btn-ghost btn-sm"
              style={{ width: "100%", justifyContent: "flex-start", gap: "8px" }}
            >
              <Plus style={{ width: 14, height: 14 }} /> {t("ai_new_session")}
            </button>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "8px" }} className="space-y-0.5">
            {convs?.map((c) => (
              <div
                key={c.id} onClick={() => setActiveId(c.id)}
                className="group"
                style={{
                  display: "flex", alignItems: "center", gap: "8px",
                  padding: "8px 10px", borderRadius: "10px", cursor: "pointer",
                  background: activeId === c.id ? "rgba(201,162,39,0.08)" : "transparent",
                  border: activeId === c.id ? "1px solid rgba(201,162,39,0.25)" : "1px solid transparent",
                  transition: "all var(--dur-fast)",
                }}
              >
                <MessageSquare style={{ width: 13, height: 13, color: activeId === c.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))", flexShrink: 0 }} />
                <span
                  className="ds-small"
                  style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 500, color: activeId === c.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))" }}
                >
                  {c.title}
                </span>
                <button
                  onClick={(e) => deleteSession(c.id, e)}
                  className="opacity-0 group-hover:opacity-100"
                  style={{ padding: 2, color: "hsl(var(--muted-foreground))", transition: "opacity var(--dur-fast)", background: "none", border: "none", cursor: "pointer" }}
                >
                  <Trash2 style={{ width: 12, height: 12 }} />
                </button>
              </div>
            ))}
            {!convs?.length && (
              <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))", textAlign: "center", padding: "32px 16px" }}>
                {t("ai_no_sessions")}
              </p>
            )}
          </div>
        </motion.aside>

        {/* ── Center chat ────────────────────────── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {activeId ? (
            <>
              {/* Messages */}
              <div style={{ flex: 1, overflowY: "auto", padding: "32px 32px 16px" }} className="space-y-4">
                <AnimatePresence initial={false}>
                  {msgs.map((m, i) => (
                    <motion.div key={m.id ?? i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                      style={{ display: "flex", gap: "12px", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}
                    >
                      {m.role === "assistant" && (
                        <div className="icon-box icon-box-sm icon-box-glow" style={{ flexShrink: 0 }}>
                          <Bot style={{ width: 14, height: 14, color: "hsl(var(--primary))" }} />
                        </div>
                      )}
                      <div
                        className="ds-small"
                        style={{
                          maxWidth: "70%", padding: "12px 16px",
                          borderRadius: m.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                          background: m.role === "user" ? "rgba(201,162,39,0.1)" : "rgba(255,255,255,0.04)",
                          border: m.role === "user" ? "1px solid rgba(201,162,39,0.2)" : "1px solid rgba(255,255,255,0.07)",
                          lineHeight: "var(--lh-body)", whiteSpace: "pre-wrap",
                          color: "hsl(var(--foreground))",
                        }}
                      >
                        {m.content}
                      </div>
                      {m.role === "user" && (
                        <div style={{ width: 30, height: 30, borderRadius: 8, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.09)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <User style={{ width: 14, height: 14, color: "hsl(var(--muted-foreground))" }} />
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>

                {/* Streaming */}
                {isStreaming && streamContent && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ display: "flex", gap: "12px" }}>
                    <div className="icon-box icon-box-sm icon-box-glow-md" style={{ flexShrink: 0, animation: "pulse 1s infinite" }}>
                      <Bot style={{ width: 14, height: 14, color: "hsl(var(--primary))" }} />
                    </div>
                    <div className="ds-small" style={{ maxWidth: "70%", padding: "12px 16px", borderRadius: "16px 16px 16px 4px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", lineHeight: "var(--lh-body)", whiteSpace: "pre-wrap" }}>
                      {streamContent}<span style={{ display: "inline-block", width: 6, height: 14, background: "hsl(var(--primary) / 0.7)", marginInlineStart: 2, borderRadius: 2, animation: "pulse 0.8s infinite" }} />
                    </div>
                  </motion.div>
                )}
                {isStreaming && !streamContent && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: "flex", gap: "12px" }}>
                    <div className="icon-box icon-box-sm" style={{ flexShrink: 0 }}>
                      <Loader2 style={{ width: 14, height: 14, color: "hsl(var(--primary))", animation: "spin 1s linear infinite" }} />
                    </div>
                    <div style={{ padding: "12px 16px", borderRadius: "16px 16px 16px 4px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", display: "flex", gap: 6, alignItems: "center" }}>
                      {[0, 1, 2].map(i => (
                        <div key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: "hsl(var(--primary) / 0.6)", animation: `bounce 1s ${i * 0.12}s infinite` }} />
                      ))}
                    </div>
                  </motion.div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input bar */}
              <div className="glass-panel" style={{ padding: "16px 24px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                {/* Model picker row */}
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                  <div style={{ position: "relative" }}>
                    <button
                      onClick={() => setShowModelPicker(p => !p)}
                      className="btn btn-ghost btn-sm"
                      style={{ gap: "6px", paddingInline: "10px", height: 30, fontSize: "12px", borderRadius: "8px", border: `1px solid ${currentChatModel.color}33` }}
                    >
                      <Sparkles style={{ width: 12, height: 12, color: currentChatModel.color }} />
                      <span style={{ color: currentChatModel.color, fontWeight: 600 }}>{currentChatModel.name}</span>
                      <ChevronDown style={{ width: 12, height: 12, opacity: 0.5 }} />
                    </button>
                    <AnimatePresence>
                      {showModelPicker && (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}
                          style={{ position: "absolute", bottom: "calc(100% + 6px)", left: 0, zIndex: 50, background: "hsl(var(--card))", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", padding: "6px", minWidth: 200, boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}
                        >
                          {CHAT_MODELS.map(m => (
                            <button
                              key={m.id}
                              onClick={() => { setChatModel(m.id); setShowModelPicker(false); }}
                              style={{ display: "flex", alignItems: "center", gap: "10px", width: "100%", padding: "8px 12px", borderRadius: "8px", background: chatModel === m.id ? `${m.color}22` : "transparent", border: "none", cursor: "pointer", textAlign: "start" }}
                            >
                              <Zap style={{ width: 14, height: 14, color: m.color, flexShrink: 0 }} />
                              <div>
                                <div style={{ fontSize: "13px", fontWeight: 600, color: "hsl(var(--foreground))" }}>{m.name}</div>
                                <div style={{ fontSize: "11px", color: "hsl(var(--muted-foreground))" }}>{m.badge}</div>
                              </div>
                              {chatModel === m.id && <Check style={{ width: 12, height: 12, color: m.color, marginInlineStart: "auto" }} />}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "10px", alignItems: "flex-end" }}>
                  <button onClick={openCall} className="btn btn-ghost btn-sm" style={{ flexShrink: 0, width: 44, height: 44, padding: 0, justifyContent: "center" }}>
                    <Mic style={{ width: 16, height: 16 }} />
                  </button>
                  <textarea
                    value={inputText} onChange={e => setInputText(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                    placeholder={t("ai_send_placeholder")}
                    className="ds-textarea"
                    rows={1}
                    style={{ flex: 1, minHeight: 44, maxHeight: 120 }}
                  />
                  <button
                    onClick={() => sendMessage()} disabled={!inputText.trim() || isStreaming}
                    className="btn btn-primary btn-sm"
                    style={{ flexShrink: 0, width: 44, height: 44, padding: 0, justifyContent: "center", background: currentChatModel.color, borderColor: currentChatModel.color }}
                  >
                    <Send style={{ width: 16, height: 16, transform: isRTL ? "rotate(180deg)" : undefined }} />
                  </button>
                </div>
                <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textAlign: "center", marginTop: "8px", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>
                  {t("ai_enter_hint")}
                </p>
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }}
                style={{ textAlign: "center", maxWidth: 440, padding: "0 24px" }}
              >
                <div className="icon-box icon-box-xl icon-box-glow-lg" style={{ margin: "0 auto 32px", boxShadow: "0 0 50px rgba(201,162,39,0.25)" }}>
                  <Bot style={{ width: 32, height: 32, color: "hsl(var(--primary))" }} />
                </div>
                <h2 className="ds-h3" style={{ marginBottom: "16px" }}>{t("ai_console")}</h2>
                <p className="ds-body" style={{ color: "hsl(var(--muted-foreground))", marginBottom: "32px", lineHeight: "var(--lh-body)" }}>
                  {t("ai_ready")}
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "24px" }}>
                  {QUICK_ACTIONS.slice(0, 3).map(a => (
                    <button
                      key={a.labelKey}
                      onClick={() => handleQuickAction(t(a.promptKey))}
                      disabled={createConv.isPending || isStreaming}
                      className="btn btn-ghost btn-sm"
                      style={{ justifyContent: "flex-start", gap: "8px", textAlign: "start" }}
                    >
                      <ChevronRight style={{ width: 12, height: 12, color: "hsl(var(--primary))", flexShrink: 0, transform: isRTL ? "rotate(180deg)" : undefined }} />
                      <span className="ds-small">{t(a.labelKey)}</span>
                    </button>
                  ))}
                </div>
                <button onClick={() => newSession()} className="btn btn-primary btn-lg">
                  <Plus style={{ width: 18, height: 18 }} /> {t("ai_start_session")}
                </button>
              </motion.div>
            </div>
          )}
        </div>

        {/* ── Right panel ────────────────────────── */}
        <motion.aside
          initial={{ x: isRTL ? -16 : 16, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="glass-panel"
          style={{ width: 288, flexShrink: 0, display: "flex", flexDirection: "column", borderInlineStart: "1px solid rgba(255,255,255,0.06)" }}
        >
          {/* Tab bar */}
          <div style={{ padding: "12px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "4px", background: "rgba(255,255,255,0.04)", padding: "4px", borderRadius: "12px" }}>
              {TABS.map(tab => (
                <button
                  key={tab.id} onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: "flex", flexDirection: "column", alignItems: "center", gap: "4px",
                    padding: "8px 4px", borderRadius: "8px",
                    background: activeTab === tab.id ? "rgba(201,162,39,0.1)" : "transparent",
                    border: activeTab === tab.id ? "1px solid rgba(201,162,39,0.25)" : "1px solid transparent",
                    color: activeTab === tab.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                    cursor: "pointer", transition: "all var(--dur-fast)",
                    fontSize: "10px", fontWeight: 500,
                  }}
                >
                  <tab.icon style={{ width: 13, height: 13 }} />
                  {tab.id === "chat" ? "Chat" : tab.id === "image" ? t("ai_design_gen").split(" ")[0] : tab.id === "boq" ? "BOQ" : t("nav_drawings")}
                </button>
              ))}
            </div>
          </div>

          {/* Tab content */}
          <div style={{ flex: 1, overflowY: "auto", padding: "16px" }}>
            {activeTab === "chat" && (
              <div>
                <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: "12px" }}>{t("ai_quick_actions")}</p>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  {QUICK_ACTIONS.map(a => (
                    <button
                      key={a.labelKey}
                      onClick={() => handleQuickAction(t(a.promptKey))}
                      disabled={createConv.isPending || isStreaming}
                      className="ds-small"
                      style={{
                        textAlign: "start", padding: "10px 12px", borderRadius: "10px",
                        border: "1px solid rgba(255,255,255,0.06)", background: "transparent",
                        color: "hsl(var(--muted-foreground))", cursor: "pointer",
                        display: "flex", alignItems: "center", gap: "8px",
                        transition: "all var(--dur-fast)",
                      }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(201,162,39,0.2)"; e.currentTarget.style.color = "hsl(var(--foreground))"; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)"; e.currentTarget.style.color = "hsl(var(--muted-foreground))"; }}
                    >
                      <ChevronRight style={{ width: 12, height: 12, color: "hsl(var(--primary))", flexShrink: 0, transform: isRTL ? "rotate(180deg)" : undefined }} />
                      {t(a.labelKey)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "image" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))" }}>{t("ai_design_gen")}</p>
                <textarea
                  value={imgPrompt} onChange={e => setImgPrompt(e.target.value)}
                  placeholder={t("ai_send_placeholder")}
                  className="ds-textarea" rows={4}
                />
                <button
                  onClick={genImage} disabled={generateImage.isPending || !imgPrompt.trim()}
                  className="btn btn-primary btn-md" style={{ width: "100%" }}
                >
                  {generateImage.isPending
                    ? <><Loader2 style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }} /> {t("ai_generating")}</>
                    : t("ai_gen_design")}
                </button>
                {generatedImg && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <img
                      src={generatedImg} alt="Generated design"
                      style={{ width: "100%", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.08)" }}
                    />
                    <a
                      href={generatedImg} download="ak-design.png"
                      className="btn btn-outline btn-sm" style={{ justifyContent: "center", gap: 6 }}
                    >
                      <Download style={{ width: 13, height: 13 }} /> {t("ai_download_png")}
                    </a>
                  </motion.div>
                )}
              </div>
            )}

            {activeTab === "boq" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))" }}>{t("ai_boq")}</p>
                  {boqRaw && (
                    <button onClick={copyBOQ} className="btn btn-ghost" style={{ padding: "2px 8px", height: "auto", fontSize: "11px", gap: "4px" }}>
                      {copied ? <><Check style={{ width: 11, height: 11 }} /> {t("ai_copied")}</> : <><Copy style={{ width: 11, height: 11 }} /> {t("ai_copy")}</>}
                    </button>
                  )}
                </div>

                {boqItems.length > 0 ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <p className="ds-caption" style={{ color: "hsl(var(--primary))", marginBottom: "8px", textTransform: "none", letterSpacing: 0 }}>
                      {boqItems.length} {t("ai_items_extracted")}
                    </p>
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                        <thead>
                          <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                            {["#", "Desc", "Unit", "Qty", "Rate", "Total"].map(h => (
                              <th key={h} style={{ padding: "6px 8px", textAlign: "start", color: "hsl(var(--muted-foreground))", fontWeight: 600, whiteSpace: "nowrap" }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {boqItems.map((item, i) => (
                            <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                              <td style={{ padding: "5px 8px", color: "hsl(var(--primary))", fontFamily: "monospace", fontWeight: 700 }}>{item.no}</td>
                              <td style={{ padding: "5px 8px", color: "hsl(var(--foreground))", lineHeight: 1.3 }}>{item.description}</td>
                              <td style={{ padding: "5px 8px", color: "hsl(var(--muted-foreground))", fontFamily: "monospace" }}>{item.unit}</td>
                              <td style={{ padding: "5px 8px", color: "hsl(var(--foreground))", fontFamily: "monospace" }}>{item.qty}</td>
                              <td style={{ padding: "5px 8px", color: "hsl(var(--muted-foreground))", fontFamily: "monospace" }}>{item.rate}</td>
                              <td style={{ padding: "5px 8px", color: "hsl(var(--primary))", fontFamily: "monospace", fontWeight: 600 }}>{item.total}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                ) : (
                  <div style={{ textAlign: "center", padding: "32px 16px" }}>
                    <BarChart3 style={{ width: 32, height: 32, color: "rgba(255,255,255,0.08)", margin: "0 auto 12px" }} />
                    <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))", marginBottom: "12px" }}>{t("ai_boq_empty")}</p>
                    <button
                      onClick={() => handleQuickAction(t("qa2_prompt"))}
                      disabled={createConv.isPending || isStreaming}
                      className="btn btn-ghost btn-sm" style={{ fontSize: "11px" }}
                    >
                      {t("ai_boq_gen_btn")}
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === "drawings" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))" }}>{t("ai_drawings_title")}</p>
                <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))", lineHeight: "var(--lh-body)" }}>{t("ai_drawings_desc")}</p>
                {[
                  { icon: FileText,    label: t("dr_floor_plan"),  desc: t("dr_floor_plan_desc") },
                  { icon: ExternalLink, label: t("dr_elevation"),   desc: t("dr_elevation_desc") },
                  { icon: Hash,        label: t("dr_section"),      desc: t("dr_section_desc") },
                  { icon: Package,     label: t("dr_panel"),        desc: t("dr_panel_desc") },
                ].map(item => (
                  <Link key={item.label} href="/drawings">
                    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.06)", background: "transparent", cursor: "pointer", transition: "all var(--dur-fast)" }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "rgba(201,162,39,0.2)"; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.06)"; }}
                    >
                      <item.icon style={{ width: 14, height: 14, color: "hsl(var(--primary))", flexShrink: 0 }} />
                      <div>
                        <p className="ds-small" style={{ fontWeight: 600 }}>{item.label}</p>
                        <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{item.desc}</p>
                      </div>
                    </div>
                  </Link>
                ))}
                <Link href="/drawings" className="btn btn-primary btn-sm" style={{ width: "100%", justifyContent: "center", gap: 6, marginTop: 4, display: "flex" }}>
                  <ExternalLink style={{ width: 13, height: 13 }} /> {t("ai_drawings_open")}
                </Link>
              </div>
            )}
          </div>
        </motion.aside>
      </div>

      {/* Voice call overlay */}
      <AnimatePresence>
        {showCall && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(6,13,26,0.85)", backdropFilter: "blur(24px)" }}
          >
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="glass-panel" style={{ borderRadius: "24px", padding: "48px 40px", textAlign: "center", maxWidth: 360 }}
            >
              <div className={cn("icon-box icon-box-xl mx-auto mb-6", callActive ? "icon-box-glow-lg" : "icon-box-glow")} style={{ boxShadow: callActive ? "0 0 60px rgba(201,162,39,0.5)" : undefined }}>
                {callActive ? <Mic style={{ width: 28, height: 28, color: "hsl(var(--primary))", animation: "pulse 1s infinite" }} />
                  : <Phone style={{ width: 28, height: 28, color: "hsl(var(--primary))" }} />}
              </div>
              <h3 className="ds-h4" style={{ marginBottom: 8 }}>AI Voice Session</h3>
              {voiceText && <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 16 }}>{voiceText}</p>}
              <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 32 }}>
                {!callActive ? (
                  <>
                    <button onClick={endCall} className="btn btn-outline btn-md"><PhoneOff style={{ width: 16, height: 16 }} /> Decline</button>
                    <button onClick={acceptCall} className="btn btn-primary btn-md"><Phone style={{ width: 16, height: 16 }} /> Accept</button>
                  </>
                ) : (
                  <button onClick={endCall} className="btn btn-md" style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.35)", color: "#ef4444" }}>
                    <PhoneOff style={{ width: 16, height: 16 }} /> End Call
                  </button>
                )}
              </div>
              <button onClick={() => setShowCall(false)} style={{ position: "absolute", top: 16, right: 16, background: "none", border: "none", cursor: "pointer", color: "hsl(var(--muted-foreground))" }}>
                <X style={{ width: 16, height: 16 }} />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppLayout>
  );
}
