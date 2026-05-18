import { AppLayout } from "@/components/layout/AppLayout";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, LayoutTemplate, BarChart3, Image, Video, FileText, Clock, TrendingUp, Loader2 } from "lucide-react";
import { useState } from "react";
import {
  useListProjects, useGetProjectStats, useCreateProject, useDeleteProject,
  getListProjectsQueryKey, getGetProjectStatsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";

export default function Projects() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: projects, isLoading } = useListProjects();
  const { data: stats }   = useGetProjectStats();
  const createProject     = useCreateProject();
  const deleteProject     = useDeleteProject();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState("design");

  const TYPE_CFG: Record<string, { icon: React.ElementType; accent: string; labelKey: "proj_design" | "proj_analysis" | "proj_video" | "proj_drawing" }> = {
    design:   { icon: Image,    accent: "hsl(var(--primary))",  labelKey: "proj_design" },
    analysis: { icon: BarChart3, accent: "#22d3ee",              labelKey: "proj_analysis" },
    video:    { icon: Video,    accent: "#a78bfa",              labelKey: "proj_video" },
    drawing:  { icon: FileText, accent: "#60a5fa",              labelKey: "proj_drawing" },
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    await createProject.mutateAsync({ data: { name: newName, type: newType } });
    setNewName(""); setShowCreate(false);
    qc.invalidateQueries({ queryKey: getListProjectsQueryKey() });
    qc.invalidateQueries({ queryKey: getGetProjectStatsQueryKey() });
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteProject.mutateAsync({ id });
    qc.invalidateQueries({ queryKey: getListProjectsQueryKey() });
    qc.invalidateQueries({ queryKey: getGetProjectStatsQueryKey() });
  };

  return (
    <AppLayout>
      <div className="ds-container" style={{ paddingTop: 40, paddingBottom: 40 }}>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 40 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
              <div className="icon-box icon-box-md icon-box-glow">
                <LayoutTemplate style={{ width: 18, height: 18, color: "hsl(var(--primary))" }} />
              </div>
              <h1 className="ds-h3">{t("proj_title")}</h1>
            </div>
            <p className="ds-body" style={{ color: "hsl(var(--muted-foreground))", paddingInlineStart: 52 }}>{t("proj_desc")}</p>
          </div>
          <button onClick={() => setShowCreate(true)} className="btn btn-primary btn-md" style={{ flexShrink: 0 }}>
            <Plus style={{ width: 16, height: 16 }} /> {t("proj_new")}
          </button>
        </motion.div>

        {/* Stats bar */}
        {stats && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16, marginBottom: 40 }}
          >
            {[
              { labelKey: "proj_total" as const,   value: stats.totalProjects,      icon: LayoutTemplate, accent: "hsl(var(--primary))" },
              { labelKey: "proj_sessions" as const, value: stats.totalConversations, icon: TrendingUp,     accent: "#22d3ee" },
              { labelKey: "proj_design" as const,   value: stats.designProjects,     icon: Image,          accent: "hsl(var(--primary))" },
              { labelKey: "proj_analysis" as const, value: stats.analysisProjects,   icon: BarChart3,      accent: "#22d3ee" },
              { labelKey: "proj_video" as const,    value: stats.videoProjects,      icon: Video,          accent: "#a78bfa" },
            ].map(s => (
              <div key={s.labelKey} className="ds-card" style={{ padding: "20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <s.icon style={{ width: 15, height: 15, color: s.accent }} />
                  <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0 }}>{t(s.labelKey)}</p>
                </div>
                <p className="ds-h3" style={{ color: s.accent, lineHeight: 1 }}>{s.value}</p>
              </div>
            ))}
          </motion.div>
        )}

        {/* Grid */}
        {isLoading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "96px 0" }}>
            <Loader2 style={{ width: 32, height: 32, color: "hsl(var(--primary))", animation: "spin 1s linear infinite" }} />
          </div>
        ) : projects?.length ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 24 }}>
            <AnimatePresence>
              {projects.map((p, i) => {
                const cfg = TYPE_CFG[p.type] ?? TYPE_CFG.design;
                const Icon = cfg.icon;
                return (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: i * 0.04 }}
                    className="ds-card ds-card-hover group"
                    style={{ overflow: "hidden", padding: 0, cursor: "pointer" }}
                  >
                    {/* Thumbnail */}
                    <div style={{ height: 140, background: "rgba(255,255,255,0.02)", position: "relative", overflow: "hidden" }}>
                      {p.thumbnailUrl ? (
                        <img src={p.thumbnailUrl} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      ) : (
                        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <Icon style={{ width: 56, height: 56, color: "rgba(255,255,255,0.04)" }} />
                        </div>
                      )}
                      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(6,13,26,0.8), transparent)" }} />

                      {/* Type badge */}
                      <div style={{ position: "absolute", top: 12, insetInlineStart: 12, display: "flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 8, background: `${cfg.accent}14`, border: `1px solid ${cfg.accent}30` }}>
                        <Icon style={{ width: 11, height: 11, color: cfg.accent }} />
                        <span className="ds-caption" style={{ color: cfg.accent, textTransform: "none", letterSpacing: 0 }}>{t(cfg.labelKey)}</span>
                      </div>

                      {/* Delete */}
                      <button
                        onClick={e => handleDelete(p.id, e)}
                        className="opacity-0 group-hover:opacity-100"
                        style={{ position: "absolute", top: 12, insetInlineEnd: 12, width: 28, height: 28, borderRadius: 8, background: "rgba(6,13,26,0.7)", border: "1px solid rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "hsl(var(--muted-foreground))", transition: "opacity var(--dur-fast)" }}
                      >
                        <Trash2 style={{ width: 13, height: 13 }} />
                      </button>
                    </div>

                    {/* Body */}
                    <div style={{ padding: "16px 20px" }}>
                      <p className="ds-body" style={{ fontWeight: 700, marginBottom: 4 }}>{p.name}</p>
                      {p.description && <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 12, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{p.description}</p>}
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Clock style={{ width: 12, height: 12, color: "hsl(var(--muted-foreground))" }} />
                        <span className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{new Date(p.createdAt).toLocaleDateString()}</span>
                        <span style={{ marginInlineStart: "auto", padding: "2px 8px", borderRadius: 6, fontSize: 11, fontWeight: 500, background: p.status === "active" ? "rgba(74,222,128,0.1)" : "rgba(255,255,255,0.05)", border: p.status === "active" ? "1px solid rgba(74,222,128,0.25)" : "1px solid rgba(255,255,255,0.08)", color: p.status === "active" ? "#4ade80" : "hsl(var(--muted-foreground))" }}>
                          {p.status}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "96px 0" }}>
            <LayoutTemplate style={{ width: 56, height: 56, color: "rgba(255,255,255,0.08)", margin: "0 auto 16px" }} />
            <h3 className="ds-h4" style={{ marginBottom: 8 }}>{t("proj_none")}</h3>
            <p className="ds-body" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 24 }}>{t("proj_create_first")}</p>
            <button onClick={() => setShowCreate(true)} className="btn btn-ghost btn-md">
              <Plus style={{ width: 16, height: 16 }} /> {t("proj_create")}
            </button>
          </div>
        )}
      </div>

      {/* Create modal */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setShowCreate(false)}
            style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(6,13,26,0.8)", backdropFilter: "blur(20px)" }}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.92, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="glass-panel-strong"
              style={{ borderRadius: "var(--r-card)", padding: 40, width: "100%", maxWidth: 480 }}
            >
              <h2 className="ds-h3" style={{ marginBottom: 32 }}>{t("proj_new_project")}</h2>

              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                <div>
                  <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 8 }}>{t("proj_name")}</p>
                  <input
                    value={newName} onChange={e => setNewName(e.target.value)}
                    placeholder={t("proj_name_ph")}
                    className="ds-input"
                    onKeyDown={e => e.key === "Enter" && handleCreate()}
                    autoFocus
                  />
                </div>

                <div>
                  <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 8 }}>{t("proj_type")}</p>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {Object.entries(TYPE_CFG).map(([type, cfg]) => (
                      <button
                        key={type} onClick={() => setNewType(type)}
                        style={{
                          display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderRadius: "var(--r-btn)",
                          background: newType === type ? `${cfg.accent}12` : "transparent",
                          border: newType === type ? `1px solid ${cfg.accent}40` : "1px solid rgba(255,255,255,0.07)",
                          color: newType === type ? cfg.accent : "hsl(var(--muted-foreground))",
                          cursor: "pointer", transition: "all var(--dur-fast)", fontWeight: 500,
                          fontSize: "var(--text-small)",
                        }}
                      >
                        <cfg.icon style={{ width: 15, height: 15 }} />{t(cfg.labelKey)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", gap: 12, marginTop: 32 }}>
                <button onClick={() => setShowCreate(false)} className="btn btn-outline btn-md" style={{ flex: 1 }}>{t("proj_cancel")}</button>
                <button onClick={handleCreate} disabled={!newName.trim() || createProject.isPending} className="btn btn-primary btn-md" style={{ flex: 1 }}>
                  {createProject.isPending ? <Loader2 style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} /> : t("proj_create_btn")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppLayout>
  );
}
