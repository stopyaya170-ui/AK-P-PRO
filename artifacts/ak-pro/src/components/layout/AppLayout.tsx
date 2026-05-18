import { ReactNode, useEffect } from "react";
import { Navbar } from "./Navbar";
import { useI18n } from "@/lib/i18n";

interface AppLayoutProps {
  children: ReactNode;
  showNav?: boolean;
}

export function AppLayout({ children, showNav = true }: AppLayoutProps) {
  const { isRTL } = useI18n();

  useEffect(() => {
    document.documentElement.dir  = isRTL ? "rtl" : "ltr";
    document.documentElement.lang = isRTL ? "ar" : "en";
  }, [isRTL]);

  return (
    <div
      className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/20"
      style={{ colorScheme: "dark" }}
    >
      {showNav && <Navbar />}

      {/* Deep ambient radial glows */}
      <div aria-hidden className="fixed pointer-events-none z-0"
        style={{
          top: "-20%", left: "15%",
          width: "70vw", height: "70vw",
          maxWidth: "700px", maxHeight: "700px",
          background: "radial-gradient(ellipse, rgba(229,169,60,0.055) 0%, transparent 65%)",
          filter: "blur(60px)",
        }}
      />
      <div aria-hidden className="fixed pointer-events-none z-0"
        style={{
          bottom: "-15%", right: "10%",
          width: "55vw", height: "55vw",
          maxWidth: "600px", maxHeight: "600px",
          background: "radial-gradient(ellipse, rgba(0,229,255,0.04) 0%, transparent 65%)",
          filter: "blur(60px)",
        }}
      />
      <div aria-hidden className="fixed pointer-events-none z-0"
        style={{
          top: "40%", left: "-10%",
          width: "40vw", height: "40vw",
          maxWidth: "450px", maxHeight: "450px",
          background: "radial-gradient(ellipse, rgba(79,158,255,0.03) 0%, transparent 65%)",
          filter: "blur(50px)",
        }}
      />

      {/* Subtle mesh grid */}
      <div aria-hidden className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.012) 1px, transparent 1px), " +
            "linear-gradient(90deg, rgba(255,255,255,0.012) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <main
        className="flex-1 flex flex-col relative z-10"
        style={{ paddingTop: showNav ? "calc(var(--navbar-h) + 6px)" : 0 }}
      >
        {children}
      </main>
    </div>
  );
}
