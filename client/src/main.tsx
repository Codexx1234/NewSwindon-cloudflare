import { trpc } from "@/lib/trpc";
import { UNAUTHED_ERR_MSG } from "@shared/const";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, TRPCClientError } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import { getLoginUrl } from "./const";
import { fetchWithClientTimeout } from "./lib/apiFetch";
import "./index.css";

const PRELOAD_RELOAD_KEY = "newswindon:preload-reload";

if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", event => {
    event.preventDefault();

    try {
      const lastReload = Number(
        window.sessionStorage.getItem(PRELOAD_RELOAD_KEY) ?? 0
      );
      const now = Date.now();

      if (now - lastReload < 60_000) {
        console.error(
          "[App Chunk Error] A new deployment is available; reload suppressed."
        );
        return;
      }

      window.sessionStorage.setItem(PRELOAD_RELOAD_KEY, String(now));
      window.location.reload();
    } catch {
      window.location.reload();
    }
  });

  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/sw.js")
        .catch(error =>
          console.warn("[Service Worker] Registration failed", error)
        );
    });
  }
}

const queryClient = new QueryClient();

const redirectToLoginIfUnauthorized = (error: unknown) => {
  if (!(error instanceof TRPCClientError)) return;
  if (typeof window === "undefined") return;

  const isUnauthorized = error.message === UNAUTHED_ERR_MSG;

  if (!isUnauthorized) return;

  window.location.href = getLoginUrl();
};

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Query Error]", error);
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Mutation Error]", error);
  }
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      fetch(input, init) {
        return fetchWithClientTimeout(input, init);
      },
    }),
  ],
});

const rootElement = document.getElementById("root");

async function bootstrap() {
  if (!rootElement) return;

  try {
    const { default: App } = await import("./App");
    createRoot(rootElement).render(
      <trpc.Provider client={trpcClient} queryClient={queryClient}>
        <QueryClientProvider client={queryClient}>
          <App />
        </QueryClientProvider>
      </trpc.Provider>
    );
  } catch (error) {
    console.error("[NewSwindon] No se pudo iniciar la aplicación", error);
    const message = error instanceof Error ? error.message : "Error de carga desconocido";
    const errorNode = document.createElement("p");
    errorNode.textContent = `No se pudo cargar la aplicación: ${message}`;
    errorNode.style.cssText = "margin:24px auto;max-width:720px;padding:16px;border:1px solid #e8b4aa;border-radius:12px;color:#8f2d22;background:#fff5f2;font:14px Arial,sans-serif";
    rootElement.appendChild(errorNode);
  }
}

void bootstrap();
