import { CookieConsent } from "@/components/CookieConsent";
import { Footer } from "@/components/Footer";
import InlineContentBridge from "@/components/InlineContentBridge";
import { MobileContactBar } from "@/components/MobileContactBar";
import { Navbar } from "@/components/Navbar";
import { ReadingProgress } from "@/components/ReadingProgress";
import { ScrollToTop } from "@/components/ScrollToTop";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import ErrorBoundary from "@/components/ErrorBoundary";
import { ThemeProvider } from "@/contexts/ThemeContext";
import "@/index.css";
import { fetchWithClientTimeout } from "@/lib/apiFetch";
import { trpc } from "@/lib/trpc";
import { initBrowserObservability } from "@/observability";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import superjson from "superjson";
import { Router } from "wouter";

const Chatbot = lazy(() =>
  import("@/components/Chatbot").then(({ Chatbot: Component }) => ({
    default: Component,
  }))
);
const ContactForm = lazy(() =>
  import("@/components/ContactForm").then(({ ContactForm: Component }) => ({
    default: Component,
  }))
);
const GallerySection = lazy(() =>
  import("@/components/GallerySection").then(
    ({ GallerySection: Component }) => ({
      default: Component,
    })
  )
);
const MapView = lazy(() =>
  import("@/components/Map").then(({ MapView: Component }) => ({
    default: Component,
  }))
);
const TestimonialsCarousel = lazy(() =>
  import("@/components/TestimonialsCarousel").then(
    ({ TestimonialsCarousel: Component }) => ({
      default: Component,
    })
  )
);
const LegacyHome = lazy(() => import("@/pages/Home"));
const LegacyEmpresas = lazy(() => import("@/pages/Empresas"));

type PublicPage = "home" | "empresas";

type RuntimeProps = {
  initialPath: string;
  children: ReactNode;
  includeToaster?: boolean;
};

/**
 * Shared browser runtime for small public islands. Each island owns an isolated
 * query client so Astro can hydrate only the interactive part it renders.
 */
export function PublicRuntime({
  initialPath,
  children,
  includeToaster = false,
}: RuntimeProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            gcTime: 10 * 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  useEffect(() => {
    initBrowserObservability();
  }, []);

  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: "/api/trpc",
          transformer: superjson,
          fetch(input, init) {
            return fetchWithClientTimeout(input, init);
          },
        }),
      ],
    })
  );

  return (
    <ErrorBoundary>
      <trpc.Provider client={trpcClient} queryClient={queryClient}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider defaultTheme="light">
            <TooltipProvider>
              {includeToaster ? <Toaster /> : null}
              <AstroRouter initialPath={initialPath}>{children}</AstroRouter>
            </TooltipProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </trpc.Provider>
    </ErrorBoundary>
  );
}

export function PublicInlineContentIsland({ initialPath }: { initialPath: string }) {
  return (
    <PublicRuntime initialPath={initialPath}>
      <InlineContentBridge />
    </PublicRuntime>
  );
}

export function PublicHeaderIsland({ initialPath }: { initialPath: string }) {
  return (
    <PublicRuntime initialPath={initialPath}>
      <PublicPageViewTracker />
      <ReadingProgress />
      <Navbar />
    </PublicRuntime>
  );
}

export function PublicFooterIsland({ initialPath }: { initialPath: string }) {
  return (
    <PublicRuntime initialPath={initialPath}>
      <Footer />
    </PublicRuntime>
  );
}

export function PublicFloatingIsland({
  initialPath,
  showChatbot = true,
}: {
  initialPath: string;
  showChatbot?: boolean;
}) {
  return (
    <PublicRuntime initialPath={initialPath}>
      <MobileContactBar />
      <WhatsAppButton />
      {showChatbot ? <ChatbotBoundary enabled /> : null}
      <ScrollToTop />
      <CookieConsent />
    </PublicRuntime>
  );
}

export function PublicContactIsland({
  initialPath,
  contactType = "individual",
  address,
  latitude,
  longitude,
}: {
  initialPath: string;
  contactType?: "individual" | "empresa";
  address: string;
  latitude?: number;
  longitude?: number;
}) {
  return (
    <PublicRuntime initialPath={initialPath} includeToaster>
      <Suspense
        fallback={
          <div className="grid gap-5" aria-busy="true" aria-live="polite">
            <div className="min-h-56 animate-pulse rounded-2xl bg-slate-100" />
            <div className="min-h-96 animate-pulse rounded-2xl bg-slate-100" />
          </div>
        }
      >
        <div className="grid gap-5">
          <MapView address={address} lat={latitude} lng={longitude} />
          <ContactForm contactType={contactType} />
        </div>
      </Suspense>
    </PublicRuntime>
  );
}

export function PublicTestimonialsIsland({
  initialPath,
}: {
  initialPath: string;
}) {
  return (
    <PublicRuntime initialPath={initialPath}>
      <Suspense
        fallback={
          <div
            className="min-h-64 animate-pulse rounded-2xl bg-slate-100"
            aria-busy="true"
          />
        }
      >
        <TestimonialsCarousel />
      </Suspense>
    </PublicRuntime>
  );
}

export function PublicGalleryIsland({ initialPath }: { initialPath: string }) {
  return (
    <PublicRuntime initialPath={initialPath}>
      <Suspense
        fallback={
          <div
            className="min-h-64 animate-pulse rounded-2xl bg-slate-100"
            aria-busy="true"
          />
        }
      >
        <GallerySection />
      </Suspense>
    </PublicRuntime>
  );
}

/** Legacy fallback used only when the Astro server artifact is unavailable. */
export function AstroPublicApp({
  page,
  initialPath,
}: {
  page: PublicPage;
  initialPath: string;
}) {
  return (
    <PublicRuntime initialPath={initialPath}>
      <div className="flex min-h-screen flex-col">
        <a href="#main-content" className="skip-link">
          Saltar al contenido principal
        </a>
        <Navbar />
        <main id="main-content" className="flex-1">
          <Suspense
            fallback={
              <div
                className="min-h-screen bg-[var(--background)]"
                aria-busy="true"
              />
            }
          >
            {page === "home" ? <LegacyHome /> : <LegacyEmpresas />}
          </Suspense>
        </main>
        <Footer />
        <MobileContactBar />
        <WhatsAppButton />
        <ChatbotBoundary enabled />
        <ScrollToTop />
      </div>
    </PublicRuntime>
  );
}

function PublicPageViewTracker() {
  const trackPageView = trpc.metrics.trackPageView.useMutation();
  const tracked = useRef(false);

  useEffect(() => {
    if (tracked.current) return;

    const trackIfAccepted = () => {
      if (tracked.current) return;
      if (window.localStorage.getItem("newswindon_cookie_consent") !== "accepted") {
        return;
      }
      tracked.current = true;
      trackPageView.mutate();
    };

    trackIfAccepted();
    window.addEventListener("newswindon-cookie-consent", trackIfAccepted);
    return () =>
      window.removeEventListener("newswindon-cookie-consent", trackIfAccepted);
    // A page view belongs to explicit analytics consent. Mutation state changes
    // must not retrigger analytics.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

function AstroRouter({
  initialPath,
  children,
}: {
  initialPath: string;
  children: ReactNode;
}) {
  const locationHook = useAstroLocation(initialPath);
  return <Router hook={() => locationHook}>{children}</Router>;
}

function ChatbotBoundary({ enabled = true }: { enabled?: boolean }) {
  const { data: featureChatbot } = trpc.settings.get.useQuery(
    { key: "feature_chatbot" },
    { enabled }
  );

  if (!enabled || featureChatbot === "false") return null;

  return (
    <Suspense fallback={null}>
      <Chatbot />
    </Suspense>
  );
}

function useAstroLocation(initialPath: string): [string, (to: string) => void] {
  const [path, setPath] = useState(() => {
    if (typeof window === "undefined") return initialPath;
    return `${window.location.pathname}${window.location.search}${window.location.hash}`;
  });

  const navigate = useCallback((to: string) => {
    if (typeof window === "undefined") return;

    const next = new URL(to, window.location.origin);
    if (
      next.pathname !== window.location.pathname ||
      next.origin !== window.location.origin
    ) {
      window.location.assign(next.href);
      return;
    }

    window.history.pushState({}, "", next.href);
    setPath(`${next.pathname}${next.search}${next.hash}`);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setPath(
        `${window.location.pathname}${window.location.search}${window.location.hash}`
      );
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  return [path, navigate];
}
