import { ReactNode } from "react";
import { Navbar } from "./Navbar";

interface AppLayoutProps {
  children: ReactNode;
  showNav?: boolean;
}

export function AppLayout({ children, showNav = true }: AppLayoutProps) {
  return (
    <div
      className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/30"
      style={{ colorScheme: "dark" }}
    >
      {showNav && <Navbar />}

      {/* Global ambient glows */}
      <div
        className="fixed pointer-events-none z-0"
        style={{
          top: "-10%",
          left: "25%",
          width: "600px",
          height: "600px",
          background: "radial-gradient(circle, rgba(201,162,39,0.06) 0%, transparent 70%)",
          borderRadius: "50%",
          filter: "blur(40px)",
        }}
      />
      <div
        className="fixed pointer-events-none z-0"
        style={{
          bottom: "-10%",
          right: "20%",
          width: "500px",
          height: "500px",
          background: "radial-gradient(circle, rgba(0,255,255,0.04) 0%, transparent 70%)",
          borderRadius: "50%",
          filter: "blur(40px)",
        }}
      />

      {/* Subtle grid */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <main
        className="flex-1 flex flex-col relative z-10"
        style={{ marginTop: showNav ? "var(--navbar-h)" : 0 }}
      >
        {children}
      </main>
    </div>
  );
}
