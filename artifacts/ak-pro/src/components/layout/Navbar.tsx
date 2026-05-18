import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  Activity, LayoutTemplate, Layers, Settings, Video, FileText,
  Image as ImageIcon, Sparkles, Code2, Calculator, Hexagon,
  ChevronDown, Wrench, Zap, ClipboardList, Menu, X,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useState, useRef, useEffect } from "react";

interface NavChild { key: string; href: string; icon: React.ElementType }
interface NavItem  { key: string; href?: string; icon: React.ElementType; children?: NavChild[] }

export function Navbar() {
  const [location, navigate] = useLocation();
  const { t, lang, setLang, isRTL } = useI18n();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen]     = useState(false);
  const dropRef   = useRef<HTMLDivElement>(null);
  const mobileRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current   && !dropRef.current.contains(e.target as Node))   setOpenDropdown(null);
      if (mobileRef.current && !mobileRef.current.contains(e.target as Node)) setMobileOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Close on route change
  useEffect(() => { setMobileOpen(false); setOpenDropdown(null); }, [location]);

  const NAV_ITEMS: NavItem[] = [
    { key: "nav_ai_tools",       href: "/ai-tools",       icon: Hexagon },
    { key: "nav_live_architect", href: "/live-architect",  icon: Activity },
    { key: "nav_image_studio",   href: "/image-studio",   icon: Sparkles },
    { key: "nav_image_analyzer", href: "/image-analyzer",  icon: ImageIcon },
    {
      key: "nav_engineering", icon: Wrench,
      children: [
        { key: "nav_structural",            href: "/structural",            icon: Calculator },
        { key: "nav_reinforcement_viewer",  href: "/reinforcement-viewer",  icon: Layers },
        { key: "nav_lisp_generator",        href: "/lisp-generator",        icon: Zap },
        { key: "nav_cad_automation",        href: "/cad-automation",        icon: Code2 },
        { key: "nav_boq",                   href: "/boq",                   icon: ClipboardList },
        { key: "nav_drawings",              href: "/drawings",              icon: FileText },
      ],
    },
    { key: "nav_video_studio", href: "/video-studio", icon: Video },
    { key: "nav_projects",     href: "/projects",     icon: LayoutTemplate },
  ];

  const isDropdownActive = (item: NavItem) =>
    item.children?.some(c => location === c.href || location.startsWith(c.href + "/")) ?? false;

  // Navigate using wouter imperative API — most reliable for iframe contexts
  const go = (href: string) => { navigate(href); };

  const pillBase: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    height: "34px",
    padding: "0 12px",
    borderRadius: "10px",
    fontSize: "12.5px",
    fontWeight: 500,
    transition: "all 0.18s ease",
    border: "1px solid transparent",
    background: "transparent",
    color: "hsl(var(--muted-foreground))",
    whiteSpace: "nowrap",
    flexShrink: 0,
    cursor: "pointer",
    textDecoration: "none",
    userSelect: "none",
  };

  const pillActive: React.CSSProperties = {
    ...pillBase,
    background: "rgba(229,169,60,0.10)",
    border: "1px solid rgba(229,169,60,0.30)",
    color: "hsl(var(--primary))",
    boxShadow: "0 0 14px rgba(229,169,60,0.15), inset 0 1px 0 rgba(255,255,255,0.05)",
  };

  const pillHover = (active: boolean) => active ? pillActive : {
    ...pillBase,
    ["--hover-bg" as any]: "rgba(255,255,255,0.05)",
  };

  return (
    <>
      {/* ─── Floating Nav Bar ────────────────────────────────── */}
      <nav
        aria-label="Main navigation"
        style={{
          position: "fixed",
          top: "10px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "calc(100% - 24px)",
          maxWidth: "1260px",
          zIndex: 9999,
          height: "52px",
          display: "flex",
          alignItems: "center",
          paddingLeft: "12px",
          paddingRight: "12px",
          gap: "6px",
          background: "rgba(8,10,20,0.82)",
          backdropFilter: "blur(28px)",
          WebkitBackdropFilter: "blur(28px)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: "16px",
          boxShadow: "0 8px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.05)",
        }}
      >
        {/* Logo */}
        <button
          onClick={() => go("/")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "9px",
            marginInlineEnd: "16px",
            flexShrink: 0,
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "4px 6px",
            borderRadius: "10px",
            transition: "opacity 0.18s",
          }}
          className="hover:opacity-80"
          title="AK P-PRO™ Home"
        >
          <div
            className="icon-box icon-box-sm icon-box-glow"
            style={{ boxShadow: "0 0 16px rgba(229,169,60,0.35)", borderRadius: "10px" }}
          >
            <Layers style={{ width: 15, height: 15, color: "hsl(var(--primary))" }} />
          </div>
          <span
            className="glow-text-primary"
            style={{ fontWeight: 800, letterSpacing: "0.1em", fontSize: "14px", color: "hsl(var(--foreground))", fontFamily: "'Plus Jakarta Sans',sans-serif" }}
          >
            AK P-PRO<span style={{ color: "hsl(var(--primary))", fontSize: "9px", verticalAlign: "super" }}>™</span>
          </span>
        </button>

        {/* Desktop Nav Links */}
        <div
          ref={dropRef}
          className="nav-desktop-links"
          style={{ flex: 1, alignItems: "center", gap: "2px", position: "relative", minWidth: 0, overflow: "visible" }}
        >
          {NAV_ITEMS.map((item) => {
            if (item.children) {
              const isActive = isDropdownActive(item);
              const isOpen   = openDropdown === item.key;
              return (
                <div key={item.key} style={{ position: "relative", flexShrink: 0 }}>
                  <button
                    onClick={() => setOpenDropdown(isOpen ? null : item.key)}
                    style={isActive || isOpen ? { ...pillActive } : { ...pillBase }}
                    onMouseEnter={e => { if (!isActive && !isOpen) { const el = e.currentTarget; el.style.background = "rgba(255,255,255,0.05)"; el.style.color = "hsl(var(--foreground))"; } }}
                    onMouseLeave={e => { if (!isActive && !isOpen) { const el = e.currentTarget; el.style.background = "transparent"; el.style.color = "hsl(var(--muted-foreground))"; } }}
                  >
                    <item.icon style={{ width: 13, height: 13, flexShrink: 0 }} />
                    {t(item.key as any)}
                    <ChevronDown style={{ width: 11, height: 11, opacity: 0.65, transition: "transform 0.18s", transform: isOpen ? "rotate(180deg)" : "none" }} />
                  </button>

                  {isOpen && (
                    <div
                      style={{
                        position: "absolute",
                        top: "calc(100% + 8px)",
                        [isRTL ? "right" : "left"]: 0,
                        zIndex: 10000,
                        background: "rgba(8,10,22,0.95)",
                        backdropFilter: "blur(28px)",
                        WebkitBackdropFilter: "blur(28px)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "14px",
                        padding: "6px",
                        minWidth: "210px",
                        boxShadow: "0 12px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.04)",
                      }}
                    >
                      {item.children.map(child => {
                        const childActive = location === child.href || location.startsWith(child.href + "/");
                        return (
                          <button
                            key={child.href}
                            onClick={() => { go(child.href); setOpenDropdown(null); }}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              padding: "9px 12px",
                              borderRadius: "9px",
                              fontSize: "13px",
                              fontWeight: 500,
                              width: "100%",
                              background: childActive ? "rgba(229,169,60,0.1)" : "transparent",
                              border: "1px solid " + (childActive ? "rgba(229,169,60,0.22)" : "transparent"),
                              color: childActive ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                              transition: "all 0.15s",
                              cursor: "pointer",
                              textAlign: isRTL ? "right" : "left",
                            }}
                            onMouseEnter={e => { if (!childActive) { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "hsl(var(--foreground))"; } }}
                            onMouseLeave={e => { if (!childActive) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "hsl(var(--muted-foreground))"; } }}
                          >
                            <child.icon style={{ width: 13, height: 13, flexShrink: 0 }} />
                            {t(child.key as any)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            const active = location === item.href || location.startsWith(item.href! + "/");
            return (
              <button
                key={item.href}
                onClick={() => go(item.href!)}
                style={active ? { ...pillActive, position: "relative" } : { ...pillBase }}
                className={cn(active && "nav-pill-active")}
                onMouseEnter={e => { if (!active) { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "hsl(var(--foreground))"; } }}
                onMouseLeave={e => { if (!active) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "hsl(var(--muted-foreground))"; } }}
              >
                <item.icon
                  style={{ width: 13, height: 13, flexShrink: 0, color: active ? "hsl(var(--primary))" : "currentColor" }}
                />
                {t(item.key as any)}
              </button>
            );
          })}
        </div>

        {/* Right controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
          {/* Language toggle */}
          <button
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            style={{
              height: "32px",
              padding: "0 11px",
              borderRadius: "9px",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.06em",
              background: "rgba(229,169,60,0.08)",
              border: "1px solid rgba(229,169,60,0.25)",
              color: "hsl(var(--primary))",
              cursor: "pointer",
              transition: "all 0.18s",
              flexShrink: 0,
              whiteSpace: "nowrap",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(229,169,60,0.16)"; e.currentTarget.style.boxShadow = "0 0 12px rgba(229,169,60,0.2)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(229,169,60,0.08)"; e.currentTarget.style.boxShadow = "none"; }}
            title={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
          >
            {lang === "ar" ? "EN" : "عربي"}
          </button>

          {/* Settings */}
          <button
            onClick={() => go("/settings")}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "32px",
              height: "32px",
              borderRadius: "9px",
              color: location.startsWith("/settings") ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
              background: location.startsWith("/settings") ? "rgba(229,169,60,0.1)" : "transparent",
              border: location.startsWith("/settings") ? "1px solid rgba(229,169,60,0.28)" : "1px solid transparent",
              cursor: "pointer",
              transition: "all 0.18s",
              flexShrink: 0,
            }}
            onMouseEnter={e => { if (!location.startsWith("/settings")) { e.currentTarget.style.background = "rgba(255,255,255,0.06)"; e.currentTarget.style.color = "hsl(var(--foreground))"; } }}
            onMouseLeave={e => { if (!location.startsWith("/settings")) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "hsl(var(--muted-foreground))"; } }}
            title="Settings"
          >
            <Settings style={{ width: 14, height: 14 }} />
          </button>

          {/* Mobile hamburger */}
          <button
            className="nav-mobile-burger"
            onClick={() => setMobileOpen(v => !v)}
            style={{
              display: "none",
              alignItems: "center",
              justifyContent: "center",
              width: "32px",
              height: "32px",
              borderRadius: "9px",
              background: mobileOpen ? "rgba(229,169,60,0.1)" : "transparent",
              border: mobileOpen ? "1px solid rgba(229,169,60,0.28)" : "1px solid rgba(255,255,255,0.08)",
              color: mobileOpen ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
              cursor: "pointer",
              transition: "all 0.18s",
              flexShrink: 0,
            }}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X style={{ width: 15, height: 15 }} /> : <Menu style={{ width: 15, height: 15 }} />}
          </button>
        </div>
      </nav>

      {/* ─── Mobile Drawer ────────────────────────────────────── */}
      {mobileOpen && (
        <div
          ref={mobileRef}
          style={{
            position: "fixed",
            top: "70px",
            left: "12px",
            right: "12px",
            background: "rgba(8,10,22,0.96)",
            backdropFilter: "blur(32px)",
            WebkitBackdropFilter: "blur(32px)",
            border: "1px solid rgba(255,255,255,0.09)",
            borderRadius: "16px",
            padding: "8px",
            zIndex: 9998,
            boxShadow: "0 20px 60px rgba(0,0,0,0.65)",
            maxHeight: "calc(100dvh - 90px)",
            overflowY: "auto",
          }}
        >
          {NAV_ITEMS.map((item) => {
            if (item.children) {
              const isActive = isDropdownActive(item);
              const isOpen = openDropdown === item.key;
              return (
                <div key={item.key}>
                  <button
                    onClick={() => setOpenDropdown(isOpen ? null : item.key)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      width: "100%",
                      padding: "11px 14px",
                      borderRadius: "10px",
                      fontSize: "14px",
                      fontWeight: 500,
                      background: isActive || isOpen ? "rgba(229,169,60,0.08)" : "transparent",
                      border: "1px solid " + (isActive || isOpen ? "rgba(229,169,60,0.22)" : "transparent"),
                      color: isActive || isOpen ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                      cursor: "pointer",
                      transition: "all 0.15s",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    <item.icon style={{ width: 16, height: 16, flexShrink: 0 }} />
                    <span style={{ flex: 1 }}>{t(item.key as any)}</span>
                    <ChevronDown style={{ width: 13, height: 13, opacity: 0.6, transition: "transform 0.18s", transform: isOpen ? "rotate(180deg)" : "none" }} />
                  </button>
                  {isOpen && (
                    <div style={{ paddingInlineStart: "20px", paddingBottom: "4px" }}>
                      {item.children.map(child => {
                        const childActive = location === child.href;
                        return (
                          <button
                            key={child.href}
                            onClick={() => { go(child.href); setOpenDropdown(null); }}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              width: "100%",
                              padding: "9px 12px",
                              borderRadius: "9px",
                              fontSize: "13px",
                              fontWeight: 500,
                              background: childActive ? "rgba(229,169,60,0.1)" : "transparent",
                              border: "1px solid " + (childActive ? "rgba(229,169,60,0.22)" : "transparent"),
                              color: childActive ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                              cursor: "pointer",
                              transition: "all 0.15s",
                              textAlign: isRTL ? "right" : "left",
                            }}
                          >
                            <child.icon style={{ width: 14, height: 14, flexShrink: 0 }} />
                            {t(child.key as any)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }
            const active = location === item.href;
            return (
              <button
                key={item.href}
                onClick={() => go(item.href!)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  width: "100%",
                  padding: "11px 14px",
                  borderRadius: "10px",
                  fontSize: "14px",
                  fontWeight: 500,
                  background: active ? "rgba(229,169,60,0.08)" : "transparent",
                  border: "1px solid " + (active ? "rgba(229,169,60,0.22)" : "transparent"),
                  color: active ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                  cursor: "pointer",
                  transition: "all 0.15s",
                  textAlign: isRTL ? "right" : "left",
                }}
              >
                <item.icon style={{ width: 16, height: 16, flexShrink: 0 }} />
                {t(item.key as any)}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
