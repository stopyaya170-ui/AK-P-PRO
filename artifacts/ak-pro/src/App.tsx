import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect } from "react";
import { I18nProvider } from "@/lib/i18n";

// Pages
import Home from "@/pages/Home";
import AiTools from "@/pages/AiTools";
import LiveArchitect from "@/pages/LiveArchitect";
import ImageAnalyzer from "@/pages/ImageAnalyzer";
import Projects from "@/pages/Projects";
import VideoStudio from "@/pages/VideoStudio";
import Drawings from "@/pages/Drawings";
import Settings from "@/pages/Settings";
import ImageStudio from "@/pages/ImageStudio";
import CadAutomation from "@/pages/CadAutomation";
import Structural from "@/pages/Structural";
import LispGenerator from "@/pages/LispGenerator";
import Boq from "@/pages/Boq";
import ReinforcementViewer from "@/pages/ReinforcementViewer";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/ai-tools" component={AiTools} />
      <Route path="/live-architect" component={LiveArchitect} />
      <Route path="/image-analyzer" component={ImageAnalyzer} />
      <Route path="/projects" component={Projects} />
      <Route path="/video-studio" component={VideoStudio} />
      <Route path="/drawings" component={Drawings} />
      <Route path="/image-studio" component={ImageStudio} />
      <Route path="/cad-automation" component={CadAutomation} />
      <Route path="/structural" component={Structural} />
      <Route path="/lisp-generator" component={LispGenerator} />
      <Route path="/boq" component={Boq} />
      <Route path="/reinforcement-viewer" component={ReinforcementViewer} />
      <Route path="/settings" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <I18nProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </I18nProvider>
  );
}

export default App;
