import { AppLayout } from "@/components/layout/AppLayout";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText, Loader2, Download, LayoutDashboard, ArrowUpRight, Layers, Square,
  Pencil, Eraser, Minus, RectangleHorizontal, Trash2, Undo2, PenLine, Wand2,
} from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { useSketchToDrawing } from "@workspace/api-client-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SCALES = ["1:50", "1:100", "1:200", "1:500"];

type Tool = "pen" | "eraser" | "line" | "rect";

interface Point { x: number; y: number; }
interface Stroke {
  tool: Tool;
  color: string;
  size: number;
  points: Point[];
  from?: Point;
  to?: Point;
}

const PALETTE = [
  "#1a1a2e", "#000000", "#374151", "#6b7280",
  "#C9A227", "#ef4444", "#3b82f6", "#22c55e",
];

export default function Drawings() {
  const { t } = useI18n();

  const TYPES = [
    { id: "floor-plan",   titleKey: "dr_floor_plan" as const,   descKey: "dr_floor_plan_desc" as const,   icon: LayoutDashboard },
    { id: "elevation",    titleKey: "dr_elevation" as const,     descKey: "dr_elevation_desc" as const,     icon: ArrowUpRight },
    { id: "section",      titleKey: "dr_section" as const,       descKey: "dr_section_desc" as const,       icon: Layers },
    { id: "panel-layout", titleKey: "dr_panel" as const,         descKey: "dr_panel_desc" as const,         icon: Square },
  ];

  const [drawingType, setDrawingType] = useState("floor-plan");
  const [scale, setScale]             = useState("1:100");
  const [description, setDescription] = useState("");
  const [tool, setTool]               = useState<Tool>("pen");
  const [color, setColor]             = useState("#1a1a2e");
  const [strokeSize, setStrokeSize]   = useState(3);
  const [strokes, setStrokes]         = useState<Stroke[]>([]);
  const [redoStack, setRedoStack]     = useState<Stroke[]>([]);
  const [isDrawing, setIsDrawing]     = useState(false);
  const [startPoint, setStartPoint]   = useState<Point | null>(null);
  const [previewStroke, setPreviewStroke] = useState<Stroke | null>(null);
  const [result, setResult]           = useState<{ b64_json: string; sketchAnalysis: string } | null>(null);
  const [sketchSnapshot, setSketchSnapshot] = useState<string | null>(null);

  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const sketchToDrawing = useSketchToDrawing();

  const TOOLS: { id: Tool; labelKey: "dr_tool_pen"|"dr_tool_eraser"|"dr_tool_line"|"dr_tool_rect"; icon: React.ElementType }[] = [
    { id: "pen",    labelKey: "dr_tool_pen",    icon: Pencil },
    { id: "eraser", labelKey: "dr_tool_eraser", icon: Eraser },
    { id: "line",   labelKey: "dr_tool_line",   icon: Minus },
    { id: "rect",   labelKey: "dr_tool_rect",   icon: RectangleHorizontal },
  ];

  const getPos = (e: React.MouseEvent | React.TouchEvent): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ("touches" in e) {
      const t = e.touches[0];
      return { x: (t.clientX - rect.left) * scaleX, y: (t.clientY - rect.top) * scaleY };
    }
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };

  const redraw = useCallback((strokeList: Stroke[], preview?: Stroke | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const drawStroke = (s: Stroke) => {
      ctx.save();
      ctx.strokeStyle = s.tool === "eraser" ? "#ffffff" : s.color;
      ctx.fillStyle   = s.tool === "eraser" ? "#ffffff" : s.color;
      ctx.lineWidth   = s.tool === "eraser" ? s.size * 4 : s.size;
      ctx.lineCap     = "round";
      ctx.lineJoin    = "round";
      ctx.globalCompositeOperation = s.tool === "eraser" ? "destination-out" : "source-over";

      if (s.tool === "pen" || s.tool === "eraser") {
        if (s.points.length < 2) {
          ctx.beginPath();
          ctx.arc(s.points[0]?.x ?? 0, s.points[0]?.y ?? 0, s.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(s.points[0].x, s.points[0].y);
          for (let i = 1; i < s.points.length; i++) {
            const mid = { x: (s.points[i - 1].x + s.points[i].x) / 2, y: (s.points[i - 1].y + s.points[i].y) / 2 };
            ctx.quadraticCurveTo(s.points[i - 1].x, s.points[i - 1].y, mid.x, mid.y);
          }
          ctx.stroke();
        }
      } else if (s.tool === "line" && s.from && s.to) {
        ctx.beginPath();
        ctx.moveTo(s.from.x, s.from.y);
        ctx.lineTo(s.to.x, s.to.y);
        ctx.stroke();
      } else if (s.tool === "rect" && s.from && s.to) {
        const w = s.to.x - s.from.x;
        const h = s.to.y - s.from.y;
        ctx.strokeRect(s.from.x, s.from.y, w, h);
      }
      ctx.restore();
    };

    strokeList.forEach(drawStroke);
    if (preview) drawStroke(preview);
  }, []);

  useEffect(() => { redraw(strokes, previewStroke); }, [strokes, previewStroke, redraw]);

  const onDown = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const pos = getPos(e);
    setIsDrawing(true);
    setRedoStack([]);
    if (tool === "pen" || tool === "eraser") {
      setStrokes(p => [...p, { tool, color, size: strokeSize, points: [pos] }]);
    } else {
      setStartPoint(pos);
    }
  };

  const onMove = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!isDrawing) return;
    const pos = getPos(e);
    if (tool === "pen" || tool === "eraser") {
      setStrokes(p => {
        const copy = [...p];
        const last = { ...copy[copy.length - 1] };
        last.points = [...last.points, pos];
        copy[copy.length - 1] = last;
        return copy;
      });
    } else if (startPoint) {
      setPreviewStroke({ tool, color, size: strokeSize, points: [], from: startPoint, to: pos });
    }
  };

  const onUp = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!isDrawing) return;
    const pos = getPos(e);
    if ((tool === "line" || tool === "rect") && startPoint) {
      setStrokes(p => [...p, { tool, color, size: strokeSize, points: [], from: startPoint, to: pos }]);
      setPreviewStroke(null);
      setStartPoint(null);
    }
    setIsDrawing(false);
  };

  const undo = () => {
    if (!strokes.length) return;
    const last = strokes[strokes.length - 1];
    setStrokes(p => p.slice(0, -1));
    setRedoStack(p => [...p, last]);
  };

  const redo = () => {
    if (!redoStack.length) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack(p => p.slice(0, -1));
    setStrokes(p => [...p, next]);
  };

  const clearCanvas = () => { setStrokes([]); setRedoStack([]); setPreviewStroke(null); };

  const isEmpty = strokes.length === 0;

  const handleConvert = async () => {
    if (isEmpty || !description.trim()) return;
    const canvas = canvasRef.current!;

    const exportCanvas = document.createElement("canvas");
    exportCanvas.width  = canvas.width;
    exportCanvas.height = canvas.height;
    const ctx = exportCanvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.drawImage(canvas, 0, 0);
    const dataUrl = exportCanvas.toDataURL("image/png");
    const base64  = dataUrl.split(",")[1];
    setSketchSnapshot(dataUrl);

    const res = await sketchToDrawing.mutateAsync({
      data: {
        sketchBase64: base64,
        description,
        drawingType,
        scale,
      },
    });
    setResult(res);
  };

  const currentType = TYPES.find(tp => tp.id === drawingType)!;

  return (
    <AppLayout>
      <div style={{ display: "flex", height: "calc(100vh - var(--navbar-h))", overflow: "hidden" }}>

        {/* ── Left Controls Panel ─────────────────── */}
        <motion.aside
          initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
          className="glass-panel"
          style={{ width: 240, flexShrink: 0, display: "flex", flexDirection: "column", borderInlineEnd: "1px solid rgba(255,255,255,0.06)", overflowY: "auto", padding: "20px 16px", gap: 20 }}
        >
          {/* Drawing type */}
          <div>
            <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 10 }}>{t("dr_type")}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {TYPES.map(tp => (
                <button
                  key={tp.id} onClick={() => setDrawingType(tp.id)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "9px 12px",
                    borderRadius: "var(--r-btn)", cursor: "pointer", textAlign: "start",
                    background: drawingType === tp.id ? "rgba(201,162,39,0.08)" : "transparent",
                    border: drawingType === tp.id ? "1px solid rgba(201,162,39,0.3)" : "1px solid rgba(255,255,255,0.06)",
                    transition: "all var(--dur-fast)",
                  }}
                >
                  <tp.icon style={{ width: 14, height: 14, color: drawingType === tp.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))", flexShrink: 0 }} />
                  <div>
                    <p className="ds-small" style={{ fontWeight: 600, color: drawingType === tp.id ? "hsl(var(--primary))" : "hsl(var(--foreground))" }}>{t(tp.titleKey)}</p>
                    <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>{t(tp.descKey)}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Scale */}
          <div>
            <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", marginBottom: 10 }}>{t("dr_scale")}</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              {SCALES.map(s => (
                <button
                  key={s} onClick={() => setScale(s)}
                  className="btn btn-sm"
                  style={{
                    fontFamily: "monospace", fontSize: 12,
                    background: scale === s ? "rgba(201,162,39,0.08)" : "transparent",
                    border: scale === s ? "1px solid rgba(201,162,39,0.3)" : "1px solid rgba(255,255,255,0.07)",
                    color: scale === s ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
            <p className="ds-caption" style={{ color: "hsl(var(--muted-foreground))" }}>{t("dr_description_label")}</p>
            <textarea
              value={description} onChange={e => setDescription(e.target.value)}
              placeholder={t("dr_description_ph")}
              className="ds-textarea"
              style={{ flex: 1, minHeight: 80, maxHeight: 160, resize: "vertical" }}
            />
          </div>

          {/* Convert button */}
          <button
            onClick={handleConvert}
            disabled={isEmpty || !description.trim() || sketchToDrawing.isPending}
            className="btn btn-primary btn-md"
            style={{ width: "100%", flexShrink: 0 }}
          >
            {sketchToDrawing.isPending
              ? <><Loader2 style={{ width: 14, height: 14, animation: "spin 1s linear infinite" }} /> {t("dr_converting")}</>
              : <><Wand2 style={{ width: 14, height: 14 }} /> {t("dr_convert")}</>
            }
          </button>
        </motion.aside>

        {/* ── Canvas Area ─────────────────────────── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* Toolbar */}
          <div
            className="glass-panel"
            style={{ padding: "8px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}
          >
            {/* Tools */}
            <div style={{ display: "flex", gap: 4 }}>
              {TOOLS.map(tl => (
                <button
                  key={tl.id} onClick={() => setTool(tl.id)}
                  title={t(tl.labelKey)}
                  style={{
                    width: 34, height: 34, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
                    background: tool === tl.id ? "rgba(201,162,39,0.12)" : "transparent",
                    border: tool === tl.id ? "1px solid rgba(201,162,39,0.35)" : "1px solid transparent",
                    color: tool === tl.id ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                    cursor: "pointer", transition: "all var(--dur-fast)",
                  }}
                >
                  <tl.icon style={{ width: 15, height: 15 }} />
                </button>
              ))}
            </div>

            <div style={{ width: 1, height: 24, background: "rgba(255,255,255,0.08)" }} />

            {/* Color palette */}
            <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
              {PALETTE.map(c => (
                <button
                  key={c} onClick={() => { setColor(c); if (tool === "eraser") setTool("pen"); }}
                  style={{
                    width: 20, height: 20, borderRadius: "50%", background: c,
                    border: color === c && tool !== "eraser" ? "2px solid hsl(var(--primary))" : "2px solid rgba(255,255,255,0.15)",
                    cursor: "pointer", flexShrink: 0, transition: "transform var(--dur-fast)",
                    transform: color === c && tool !== "eraser" ? "scale(1.25)" : "scale(1)",
                  }}
                />
              ))}
              {/* Custom color */}
              <label style={{ position: "relative", cursor: "pointer" }} title="Custom color">
                <input type="color" value={color} onChange={e => { setColor(e.target.value); setTool("pen"); }}
                  style={{ position: "absolute", opacity: 0, width: 0, height: 0 }} />
                <div style={{ width: 20, height: 20, borderRadius: "50%", background: "conic-gradient(red,yellow,lime,cyan,blue,magenta,red)", border: "2px solid rgba(255,255,255,0.2)", cursor: "pointer" }} />
              </label>
            </div>

            <div style={{ width: 1, height: 24, background: "rgba(255,255,255,0.08)" }} />

            {/* Stroke size */}
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", whiteSpace: "nowrap", textTransform: "none", letterSpacing: 0 }}>{t("dr_stroke_size")}:</span>
              <input
                type="range" min={1} max={20} value={strokeSize}
                onChange={e => setStrokeSize(Number(e.target.value))}
                style={{ width: 80, accentColor: "hsl(var(--primary))" }}
              />
              <span className="ds-caption" style={{ color: "hsl(var(--primary))", fontFamily: "monospace", textTransform: "none", letterSpacing: 0, minWidth: 20 }}>{strokeSize}</span>
            </div>

            <div style={{ width: 1, height: 24, background: "rgba(255,255,255,0.08)" }} />

            {/* Undo / Redo / Clear */}
            <div style={{ display: "flex", gap: 4 }}>
              <button onClick={undo} disabled={!strokes.length} title="Undo"
                style={{ width: 34, height: 34, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "1px solid transparent", color: strokes.length ? "hsl(var(--muted-foreground))" : "rgba(255,255,255,0.15)", cursor: strokes.length ? "pointer" : "not-allowed", transition: "all var(--dur-fast)" }}
              >
                <Undo2 style={{ width: 14, height: 14 }} />
              </button>
              <button onClick={redo} disabled={!redoStack.length} title="Redo"
                style={{ width: 34, height: 34, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "1px solid transparent", color: redoStack.length ? "hsl(var(--muted-foreground))" : "rgba(255,255,255,0.15)", cursor: redoStack.length ? "pointer" : "not-allowed", transition: "all var(--dur-fast)", transform: "scaleX(-1)" }}
              >
                <Undo2 style={{ width: 14, height: 14 }} />
              </button>
              <button onClick={clearCanvas} disabled={isEmpty} title={t("dr_tool_clear")}
                style={{ width: 34, height: 34, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "1px solid transparent", color: !isEmpty ? "#ef4444" : "rgba(255,255,255,0.15)", cursor: !isEmpty ? "pointer" : "not-allowed", transition: "all var(--dur-fast)" }}
              >
                <Trash2 style={{ width: 14, height: 14 }} />
              </button>
            </div>

            {/* Stroke preview dot */}
            <div style={{ marginInlineStart: "auto", display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{
                width: Math.max(6, Math.min(20, strokeSize * 1.5)),
                height: Math.max(6, Math.min(20, strokeSize * 1.5)),
                borderRadius: "50%",
                background: tool === "eraser" ? "rgba(255,255,255,0.2)" : color,
                border: "1px solid rgba(255,255,255,0.2)",
                flexShrink: 0,
              }} />
              <span className="ds-caption" style={{ color: "hsl(var(--muted-foreground))", textTransform: "none", letterSpacing: 0 }}>
                {t(TOOLS.find(tl => tl.id === tool)!.labelKey)} · {t(TYPES.find(tp => tp.id === drawingType)!.titleKey)} · {scale}
              </span>
            </div>
          </div>

          {/* Canvas + result split */}
          <div style={{ flex: 1, display: "grid", gridTemplateColumns: result ? "1fr 1fr" : "1fr", overflow: "hidden" }}>

            {/* Drawing canvas */}
            <div
              ref={containerRef}
              style={{ position: "relative", overflow: "hidden", background: "#fff", cursor: tool === "eraser" ? "cell" : "crosshair" }}
            >
              <canvas
                ref={canvasRef}
                width={1200}
                height={900}
                onMouseDown={onDown}
                onMouseMove={onMove}
                onMouseUp={onUp}
                onMouseLeave={onUp}
                onTouchStart={onDown}
                onTouchMove={onMove}
                onTouchEnd={onUp}
                style={{ width: "100%", height: "100%", display: "block", touchAction: "none" }}
              />

              {/* Empty state overlay */}
              <AnimatePresence>
                {isEmpty && (
                  <motion.div
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}
                  >
                    <PenLine style={{ width: 48, height: 48, color: "rgba(201,162,39,0.2)", marginBottom: 12 }} />
                    <p style={{ color: "rgba(0,0,0,0.25)", fontSize: 15, fontWeight: 500, textAlign: "center" }}>
                      {t("dr_canvas_hint")}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Grid overlay for reference */}
              <div
                style={{
                  position: "absolute", inset: 0, pointerEvents: "none",
                  backgroundImage: "linear-gradient(rgba(201,162,39,0.06) 1px,transparent 1px),linear-gradient(90deg,rgba(201,162,39,0.06) 1px,transparent 1px)",
                  backgroundSize: "48px 48px",
                  mixBlendMode: "multiply",
                }}
              />

              {/* Canvas label */}
              <div style={{ position: "absolute", top: 12, insetInlineStart: 16, display: "flex", alignItems: "center", gap: 6, pointerEvents: "none" }}>
                <FileText style={{ width: 12, height: 12, color: "rgba(201,162,39,0.5)" }} />
                <span style={{ fontSize: 11, fontWeight: 600, color: "rgba(201,162,39,0.5)", letterSpacing: "0.08em" }}>
                  {t(currentType.titleKey).toUpperCase()} · {scale}
                </span>
              </div>
            </div>

            {/* Result panel */}
            <AnimatePresence>
              {result && (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }}
                  style={{ display: "flex", flexDirection: "column", background: "#f8f8f8", borderInlineStart: "1px solid rgba(0,0,0,0.08)", overflow: "hidden" }}
                >
                  {/* Result toolbar */}
                  <div style={{ padding: "8px 16px", background: "#fff", borderBottom: "1px solid rgba(0,0,0,0.08)", display: "flex", alignItems: "center", gap: 10 }}>
                    <FileText style={{ width: 14, height: 14, color: "rgba(201,162,39,0.7)" }} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#374151", letterSpacing: "0.06em" }}>
                      {t(currentType.titleKey).toUpperCase()} · {scale} · AK P-PRO™
                    </span>
                    <div style={{ marginInlineStart: "auto", display: "flex", gap: 6 }}>
                      <a
                        href={`data:image/png;base64,${result.b64_json}`}
                        download="architectural-drawing.png"
                        style={{ display: "flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 6, background: "rgba(201,162,39,0.1)", border: "1px solid rgba(201,162,39,0.3)", color: "#92740a", fontSize: 11, fontWeight: 600, textDecoration: "none", cursor: "pointer" }}
                      >
                        <Download style={{ width: 11, height: 11 }} /> {t("dr_download")}
                      </a>
                    </div>
                  </div>

                  {/* Generated drawing */}
                  <div style={{ flex: 1, overflow: "auto", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: 16 }}>
                    <img
                      src={`data:image/png;base64,${result.b64_json}`}
                      alt="Generated architectural drawing"
                      style={{ maxWidth: "100%", boxShadow: "0 4px 24px rgba(0,0,0,0.15)", borderRadius: 4 }}
                    />
                  </div>

                  {/* AI analysis */}
                  <div style={{ padding: "12px 16px", background: "#fff", borderTop: "1px solid rgba(0,0,0,0.08)" }}>
                    <p style={{ fontSize: 10, fontWeight: 700, color: "rgba(201,162,39,0.8)", letterSpacing: "0.08em", marginBottom: 4 }}>
                      {t("dr_ai_read").toUpperCase()}
                    </p>
                    <p style={{ fontSize: 12, color: "#6b7280", lineHeight: 1.5 }}>{result.sketchAnalysis}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Loading overlay */}
          <AnimatePresence>
            {sketchToDrawing.isPending && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ position: "absolute", inset: 0, zIndex: 50, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(6,13,26,0.7)", backdropFilter: "blur(12px)" }}
              >
                {/* Snapshot of sketch */}
                {sketchSnapshot && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
                    style={{ width: 200, height: 150, borderRadius: 12, overflow: "hidden", boxShadow: "0 8px 40px rgba(0,0,0,0.5)", marginBottom: 24, border: "2px solid rgba(201,162,39,0.3)" }}
                  >
                    <img src={sketchSnapshot} alt="Sketch snapshot" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </motion.div>
                )}
                <motion.div
                  animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  style={{ width: 48, height: 48, borderRadius: "50%", border: "3px solid rgba(201,162,39,0.2)", borderTopColor: "hsl(var(--primary))", marginBottom: 16 }}
                />
                <p className="ds-body" style={{ fontWeight: 600, marginBottom: 6 }}>{t("dr_drawing_prog")}</p>
                <p className="ds-small" style={{ color: "hsl(var(--muted-foreground))" }}>{t("dr_drawing_sub")}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </AppLayout>
  );
}
