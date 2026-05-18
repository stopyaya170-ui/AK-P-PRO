import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  Activity, LayoutTemplate, Layers, Settings, Video, FileText,
  Image as ImageIcon, Sparkles, Code2, Calculator, Hexagon,
  ChevronDown, Wrench, Zap, ClipboardList, Menu, X,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useState, useRef, useEffect } from "react";

interface NavItem {
  key: string;
  href?: string;
  icon: React.ElementType;
  children?: Array<{ key: string; href: string; icon: React.ElementType }>;
}

export function Navbar() {
  const [location] = useLocation();
  const { t, lang, setLang, isRTL } = useI18n();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);
  const mobileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
      if (mobileRef.current && !mobileRef.current.contains(e.target as Node)) {
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Close mobile menu on navigation
  useEffect(() => {
    setMobileOpen(false);
    setOpenDropdown(null);
  }, [location]);

  const NAV_ITEMS: NavItem[] = [
    { key: "nav_ai_tools",       href: "/ai-tools",       icon: Hexagon },
    { key: "nav_live_architect", href: "/live-architect",  icon: Activity },
    { key: "nav_image_studio",   href: "/image-studio",   icon: Sparkles },
    { key: "nav_image_analyzer", href: "/image-analyzer",  icon: ImageIcon },
    {
      key: "nav_engineering",
      icon: Wrench,
      children: [
        { key: "nav_structural",     href: "/structural",      icon: Calculator },
        { key: "nav_lisp_generator", href: "/lisp-generator",  icon: Zap },
        { key: "nav_cad_automation", href: "/cad-automation",  icon: Code2 },
        { key: "nav_boq",            href: "/boq",             icon: ClipboardList },
        { key: "nav_drawings",       href: "/drawings",        icon: FileText },
      ],
    },
    { key: "nav_video_studio",   href: "/video-studio",    icon: Video },
    { key: "nav_projects",       href: "/projects",        icon: LayoutTemplate },
  ] as const;

  const isDropdownActive = (item: NavItem) =>
    item.children?.some(c => location.startsWith(c.href)) ?? false;

  const navItemStyle = (active: boolean, open = false): React.CSSProperties => ({
    display: "flex",
    alignItems: "center",
    gap: "6px",
    height: "36px",
    padding: "0 10px",
    borderRadius: "10px",
    fontSize: "13px",
    fontWeight: 500,
    transition: "all var(--dur-fast) var(--ease)",
    border: active || open ? "1px solid rgba(201,162,39,0.3)" : "1px solid transparent",
    background: active || open ? "rgba(201,162,39,0.08)" : "transparent",
    color: active || open ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
    boxShadow: active ? "0 0 12px rgba(201,162,39,0.15)" : "none",
    whiteSpace: "nowrap",
    flexShrink: 0,
    cursor: "pointer",
    textDecoration: "none",
  });

  return (
    <nav
      className="fixed top-0 left-0 w-full z-50 glass-panel"
      style={{
        height: "var(--navbar-h)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <div
        style={{
          height: "100%",
          display: "flex",
          alignItems: "center",
          paddingLeft: "var(--container-px)",
          paddingRight: "var(--container-px)",
          gap: "8px",
          position: "relative",
        }}
      >
        {/* Logo */}
        <Link
          href="/"
          style={{ display: "flex", alignItems: "center", gap: "10px", marginInlineEnd: "24px", flexShrink: 0, textDecoration: "none" }}
          className="group"
        >
          <div
            className="icon-box icon-box-sm icon-box-glow"
            style={{ boxShadow: "0 0 18px rgba(201,162,39,0.35)" }}
          >
            <Layers style={{ width: 16, height: 16, color: "hsl(var(--primary))" }} />
          </div>
          <span
            className="glow-text-primary"
            style={{ fontWeight: 700, letterSpacing: "0.12em", fontSize: "15px", color: "hsl(var(--foreground))" }}
          >
            AK P-PRO<span style={{ color: "hsl(var(--primary))", fontSize: "10px", verticalAlign: "super" }}>™</span>
          </span>
        </Link>

        {/* Desktop Nav links */}
        <div
          ref={dropRef}
          className="nav-desktop-links"
          style={{ flex: 1, display: "flex", alignItems: "center", gap: "2px", position: "relative", minWidth: 0, overflow: "hidden" }}
        >
          {NAV_ITEMS.map((item) => {
            if (item.children) {
              const isActive = isDropdownActive(item);
              const isOpen = openDropdown === item.key;
              return (
                <div key={item.key} style={{ position: "relative", flexShrink: 0 }}>
                  <button
                    onClick={() => setOpenDropdown(isOpen ? null : item.key)}
                    style={navItemStyle(isActive, isOpen)}
                    className={cn(!(isActive || isOpen) && "hover:!text-foreground hover:!bg-white/5")}
                  >
                    <item.icon style={{ width: 14, height: 14, flexShrink: 0 }} />
                    {t(item.key as any)}
                    <ChevronDown style={{ width: 12, height: 12, opacity: 0.6, transition: "transform 0.2s", transform: isOpen ? "rotate(180deg)" : "none" }} />
                  </button>

                  {isOpen && (
                    <div
                      style={{
                        position: "absolute",
                        top: "calc(100% + 6px)",
                        [isRTL ? "right" : "left"]: 0,
                        zIndex: 100,
                        background: "hsl(var(--card))",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: 12,
                        padding: 6,
                        minWidth: 200,
                        boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                      }}
                    >
                      {item.children.map(child => {
                        const childActive = location.startsWith(child.href);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setOpenDropdown(null)}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                              padding: "9px 12px",
                              borderRadius: 8,
                              fontSize: 13,
                              fontWeight: 500,
                              background: childActive ? "rgba(201,162,39,0.1)" : "transparent",
                              border: childActive ? "1px solid rgba(201,162,39,0.2)" : "1px solid transparent",
                              color: childActive ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                              transition: "all 0.15s",
                              textDecoration: "none",
                            }}
                            className={cn(!childActive && "hover:!text-foreground hover:!bg-white/5")}
                          >
                            <child.icon style={{ width: 14, height: 14, color: childActive ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))", flexShrink: 0 }} />
                            {t(child.key as any)}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            const active = location.startsWith(item.href!);
            return (
              <Link
                key={item.href}
                href={item.href!}
                style={navItemStyle(active)}
                className={cn(!active && "hover:!text-foreground hover:!bg-white/5")}
              >
                <item.icon
                  style={{
                    width: 14,
                    height: 14,
                    color: active ? "hsl(var(--primary))" : "currentColor",
                    flexShrink: 0,
                  }}
                />
                {t(item.key as any)}
              </Link>
            );
          })}
        </div>

        {/* Right side: lang toggle + settings + mobile burger */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
          <button
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              height: "34px",
              padding: "0 12px",
              borderRadius: "10px",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.04em",
              background: "rgba(201,162,39,0.08)",
              border: "1px solid rgba(201,162,39,0.25)",
              color: "hsl(var(--primary))",
              cursor: "pointer",
              transition: "all var(--dur-fast)",
              whiteSpace: "nowrap",
            }}
            className="hover:!bg-primary/15"
            title={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
          >
            {lang === "ar" ? "EN" : "عربي"}
          </button>

          <Link
            href="/settings"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "34px",
              height: "34px",
              borderRadius: "10px",
              color: "hsl(var(--muted-foreground))",
              transition: "all var(--dur-fast) var(--ease)",
              border: "1px solid transparent",
              textDecoration: "none",
            }}
            className={cn(
              location.startsWith("/settings") && "!border-primary/30 !bg-primary/10 !text-primary",
              "hover:!text-foreground hover:!bg-white/5"
            )}
          >
            <Settings style={{ width: 16, height: 16 }} />
          </Link>

          {/* Mobile hamburger */}
          <button
            className="nav-mobile-burger"
            onClick={() => setMobileOpen(v => !v)}
            style={{
              display: "none",
              alignItems: "center",
              justifyContent: "center",
              width: "34px",
              height: "34px",
              borderRadius: "10px",
              background: mobileOpen ? "rgba(201,162,39,0.08)" : "transparent",
              border: mobileOpen ? "1px solid rgba(201,162,39,0.25)" : "1px solid rgba(255,255,255,0.08)",
              color: mobileOpen ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
              cursor: "pointer",
              transition: "all var(--dur-fast)",
              flexShrink: 0,
            }}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X style={{ width: 16, height: 16 }} /> : <Menu style={{ width: 16, height: 16 }} />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      {mobileOpen && (
        <div
          ref={mobileRef}
          className="nav-mobile-menu"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: "12px",
            right: "12px",
            background: "hsl(var(--card))",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "16px",
            padding: "8px",
            zIndex: 200,
            boxShadow: "0 16px 48px rgba(0,0,0,0.5)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            maxHeight: "calc(100dvh - 80px)",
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
                      padding: "10px 12px",
                      borderRadius: "10px",
                      fontSize: "14px",
                      fontWeight: 500,
                      background: isActive || isOpen ? "rgba(201,162,39,0.08)" : "transparent",
                      border: "1px solid transparent",
                      color: isActive || isOpen ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                      cursor: "pointer",
                      transition: "all 0.15s",
                      textAlign: isRTL ? "right" : "left",
                    }}
                  >
                    <item.icon style={{ width: 16, height: 16, flexShrink: 0 }} />
                    <span style={{ flex: 1 }}>{t(item.key as any)}</span>
                    <ChevronDown style={{ width: 14, height: 14, opacity: 0.6, transition: "transform 0.2s", transform: isOpen ? "rotate(180deg)" : "none" }} />
                  </button>
                  {isOpen && (
                    <div style={{ paddingInlineStart: "16px", paddingBottom: "4px" }}>
                      {item.children.map(child => {
                        const childActive = location.startsWith(child.href);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              padding: "9px 12px",
                              borderRadius: "8px",
                              fontSize: "13px",
                              fontWeight: 500,
                              background: childActive ? "rgba(201,162,39,0.1)" : "transparent",
                              border: "1px solid transparent",
                              color: childActive ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                              transition: "all 0.15s",
                              textDecoration: "none",
                            }}
                          >
                            <child.icon style={{ width: 14, height: 14, flexShrink: 0 }} />
                            {t(child.key as any)}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }
            const active = location.startsWith(item.href!);
            return (
              <Link
                key={item.href}
                href={item.href!}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  fontSize: "14px",
                  fontWeight: 500,
                  background: active ? "rgba(201,162,39,0.08)" : "transparent",
                  border: "1px solid transparent",
                  color: active ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                  transition: "all 0.15s",
                  textDecoration: "none",
                }}
              >
                <item.icon style={{ width: 16, height: 16, color: active ? "hsl(var(--primary))" : "currentColor", flexShrink: 0 }} />
                {t(item.key as any)}
              </Link>
            );
          })}
        </div>
      )}
    </nav>
  );
}
