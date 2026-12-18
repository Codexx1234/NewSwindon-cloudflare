import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { lazy, Suspense, useEffect, useRef } from "react";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import InlineContentBridge from "./components/InlineContentBridge";
import { PageTransition } from "./components/PageTransition";
import { ThemeProvider } from "./contexts/ThemeContext";
import { trpc } from "./lib/trpc";

const Home = lazy(() => import("./pages/Home"));
const Empresas = lazy(() => import("./pages/Empresas"));
const Cursos = lazy(() => import("./pages/Cursos"));
const Cambridge = lazy(() => import("./pages/Cambridge"));
const InglesNinos = lazy(() => import("./pages/InglesNinos"));
const InglesAdultos = lazy(() => import("./pages/InglesAdultos"));
const Conversacion = lazy(() => import("./pages/Conversacion"));
const Profesorados = lazy(() => import("./pages/Profesorados"));
const Editar = lazy(() => import("./pages/Editar"));
const Legal = lazy(() => import("./pages/Legal"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const Navbar = lazy(() =>
  import("./components/Navbar").then(({ Navbar: Component }) => ({
    default: Component,
  }))
);
const Footer = lazy(() =>
  import("./components/Footer").then(({ Footer: Component }) => ({
    default: Component,
  }))
);
const WhatsAppButton = lazy(() =>
  import("./components/WhatsAppButton").then(
    ({ WhatsAppButton: Component }) => ({ default: Component })
  )
);
const MobileContactBar = lazy(() =>
  import("./components/MobileContactBar").then(
    ({ MobileContactBar: Component }) => ({ default: Component })
  )
);
const ScrollToTop = lazy(() =>
  import("./components/ScrollToTop").then(({ ScrollToTop: Component }) => ({
    default: Component,
  }))
);
const ReadingProgress = lazy(() =>
  import("./components/ReadingProgress").then(
    ({ ReadingProgress: Component }) => ({ default: Component })
  )
);
const Chatbot = lazy(() =>
  import("./components/Chatbot").then(({ Chatbot: Component }) => ({
    default: Component,
  }))
);

const PUBLIC_ANALYTICS_ROUTES = new Set([
  "/",
  "/empresas",
  "/cursos",
  "/cambridge",
  "/ingles-para-ninos",
  "/ingles-adolescentes-adultos",
  "/conversacion",
  "/profesorados-traductorado",
]);

function PublicLayout({ children }: { children: React.ReactNode }) {
  const { data: featureChatbot } = trpc.settings.get.useQuery({
    key: "feature_chatbot",
  });
  const chatbotEnabled = featureChatbot !== "false";

  return (
    <div className="min-h-screen flex flex-col">
      <InlineContentBridge />
      <Suspense fallback={<div className="h-20" aria-hidden="true" />}>
        <ReadingProgress />
        <Navbar />
      </Suspense>
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary" />
            </div>
          }
        >
          {children}
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <Footer />
        <MobileContactBar />
        <WhatsAppButton />
        {chatbotEnabled ? <Chatbot /> : null}
        <ScrollToTop />
      </Suspense>
    </div>
  );
}

function useScrollToTopOnRouteChange() {
  const [location] = useLocation();
  const hasNavigatedRef = useRef(false);

  useEffect(() => {
    if (!hasNavigatedRef.current) {
      hasNavigatedRef.current = true;
      return;
    }

    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location]);
}

function Router() {
  const [location] = useLocation();
  const trackPageView = trpc.metrics.trackPageView.useMutation();
  const lastTrackedLocationRef = useRef<string | null>(null);

  useScrollToTopOnRouteChange();

  useEffect(() => {
    // Admin/login traffic is operational traffic, not a public page view.
    if (!PUBLIC_ANALYTICS_ROUTES.has(location)) return;
    if (lastTrackedLocationRef.current === location) return;

    lastTrackedLocationRef.current = location;
    trackPageView.mutate();
    // The mutation result changes identity as its state changes, so route is the
    // intentional dependency. Including the mutation object causes a loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  return (
    <Switch>
        <Route path="/">
          <PageTransition key="home" skipInitialAnimation>
            <PublicLayout>
              <Home />
            </PublicLayout>
          </PageTransition>
        </Route>
        <Route path="/empresas">
          <PageTransition key="empresas">
            <PublicLayout>
              <Empresas />
            </PublicLayout>
          </PageTransition>
        </Route>
        <Route path="/cursos">
          <PageTransition key="cursos">
            <PublicLayout>
              <Cursos />
            </PublicLayout>
          </PageTransition>
        </Route>
        <Route path="/cambridge">
          <PageTransition key="cambridge">
            <PublicLayout>
              <Cambridge />
            </PublicLayout>
          </PageTransition>
        </Route>
        <Route path="/ingles-para-ninos">
          <PageTransition key="ingles-para-ninos">
            <PublicLayout>
              <InglesNinos />
            </PublicLayout>
          </PageTransition>
        </Route>
        <Route path="/ingles-adolescentes-adultos">
          <PageTransition key="ingles-adolescentes-adultos">
            <PublicLayout>
              <InglesAdultos />
            </PublicLayout>
          </PageTransition>
        </Route>
        <Route path="/conversacion">
          <PageTransition key="conversacion">
            <PublicLayout>
              <Conversacion />
            </PublicLayout>
          </PageTransition>
        </Route>
        <Route path="/profesorados-traductorado">
          <PageTransition key="profesorados-traductorado">
            <PublicLayout>
              <Profesorados />
            </PublicLayout>
          </PageTransition>
        </Route>
        <Route path="/editar">
          <PageTransition key="editar">
            <Editar />
          </PageTransition>
        </Route>
        <Route path="/legal">
          <PageTransition key="legal" skipInitialAnimation>
            <PublicLayout>
              <Legal />
            </PublicLayout>
          </PageTransition>
        </Route>
        <Route path="/404">
          <PageTransition key="404">
            <PublicLayout>
              <NotFound />
            </PublicLayout>
          </PageTransition>
        </Route>
        <Route>
          <PageTransition key="not-found">
            <PublicLayout>
              <NotFound />
            </PublicLayout>
          </PageTransition>
        </Route>
      </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
