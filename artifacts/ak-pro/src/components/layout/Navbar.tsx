import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  Activity, LayoutTemplate, Layers, Settings, Video, FileText,
  Image as ImageIcon, Sparkles, Code2, Calculator, Hexagon,
  ChevronDown, Wrench, Zap, ClipboardList,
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
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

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

  return (
    <nav
      className="fixed top-0 left-0 w-full z-50 glass-panel"
      style={{
        height: "var(--navbar-h)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        display: "flex",
        alignItems: "center",
        paddingLeft: "var(--container-px)",
        paddingRight: "var(--container-px)",
      }}
    >
      {/* Logo */}
      <Link
        href="/"
        style={{ display: "flex", alignItems: "center", gap: "10px", marginInlineEnd: "32px", flexShrink: 0 }}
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

      {/* Nav links */}
      <div ref={dropRef} className="flex-1 flex items-center gap-0.5 overflow-x-auto no-scrollbar" style={{ position: "relative" }}>
        {NAV_ITEMS.map((item) => {
          if (item.children) {
            const isActive = isDropdownActive(item);
            const isOpen = openDropdown === item.key;
            return (
              <div key={item.key} style={{ position: "relative", flexShrink: 0 }}>
                <button
                  onClick={() => setOpenDropdown(isOpen ? null : item.key)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    height: "36px",
                    padding: "0 12px",
                    borderRadius: "10px",
                    fontSize: "var(--text-small)",
                    fontWeight: 500,
                    transition: "all var(--dur-fast) var(--ease)",
                    border: isActive || isOpen ? "1px solid rgba(201,162,39,0.3)" : "1px solid transparent",
                    background: isActive || isOpen ? "rgba(201,162,39,0.08)" : "transparent",
                    color: isActive || isOpen ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                    boxShadow: isActive ? "0 0 12px rgba(201,162,39,0.15)" : "none",
                    cursor: "pointer",
                  }}
                  className={cn(!(isActive || isOpen) && "hover:!text-foreground hover:!bg-white/5")}
                >
                  <item.icon style={{ width: 15, height: 15, flexShrink: 0 }} />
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
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                height: "36px",
                padding: "0 12px",
                borderRadius: "10px",
                fontSize: "var(--text-small)",
                fontWeight: 500,
                transition: "all var(--dur-fast) var(--ease)",
                border: active ? "1px solid rgba(201,162,39,0.3)" : "1px solid transparent",
                background: active ? "rgba(201,162,39,0.08)" : "transparent",
                color: active ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                boxShadow: active ? "0 0 12px rgba(201,162,39,0.15)" : "none",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
              className={cn(!active && "hover:!text-foreground hover:!bg-white/5")}
            >
              <item.icon
                style={{
                  width: 16,
                  height: 16,
                  color: active ? "hsl(var(--primary))" : "currentColor",
                  flexShrink: 0,
                }}
              />
              {t(item.key as any)}
            </Link>
          );
        })}
      </div>

      {/* Language toggle + Settings */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginInlineStart: "16px", flexShrink: 0 }}>
        <button
          onClick={() => setLang(lang === "ar" ? "en" : "ar")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            height: "36px",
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
          }}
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
            width: "36px",
            height: "36px",
            borderRadius: "10px",
            color: "hsl(var(--muted-foreground))",
            transition: "all var(--dur-fast) var(--ease)",
            border: "1px solid transparent",
          }}
          className={cn(
            location.startsWith("/settings") && "!border-primary/30 !bg-primary/10 !text-primary",
            "hover:!text-foreground hover:!bg-white/5"
          )}
        >
          <Settings style={{ width: 16, height: 16 }} />
        </Link>
      </div>
    </nav>
  );
}
