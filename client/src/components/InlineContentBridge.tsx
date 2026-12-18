import { useEffect, useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";

type InlineEditKind = "text" | "image" | "alt" | "href";
type InlineEdit = { selector: string; kind: InlineEditKind; value: string };

const safeImage = (value: string) => /^(https?:\/\/|\/)(?!\/)/i.test(value);
const safeHref = (value: string) => /^(#|\/)(?!\/)|^https?:\/\/|^mailto:|^tel:/i.test(value);

function applyEdit(edit: InlineEdit) {
  let node: Element | null = null;
  try {
    node = document.querySelector(edit.selector);
  } catch {
    return;
  }
  if (!node) return;
  if (edit.kind === "text") node.textContent = edit.value.slice(0, 5_000);
  if (edit.kind === "image" && node instanceof HTMLImageElement && safeImage(edit.value)) node.src = edit.value;
  if (edit.kind === "alt" && node instanceof HTMLImageElement) node.alt = edit.value.slice(0, 500);
  if (edit.kind === "href" && node instanceof HTMLAnchorElement && safeHref(edit.value)) node.href = edit.value;
}

function selectorFor(node: Element) {
  if (node.id && document.querySelectorAll("#" + CSS.escape(node.id)).length === 1) {
    return "#" + CSS.escape(node.id);
  }
  const parts: string[] = [];
  let current: Element | null = node;
  while (current && current !== document.body && parts.length < 8) {
    const tag = current.tagName.toLowerCase();
    const currentTagName = current.tagName;
    const parentElement: Element | null = current.parentElement;
    if (!parentElement) break;
    const siblings = Array.from(parentElement.children).filter(
      (child: Element) => child.tagName === currentTagName
    );
    const index = siblings.indexOf(current) + 1;
    parts.unshift(tag + ":nth-of-type(" + index + ")");
    if (parentElement.id) {
      parts.unshift("#" + CSS.escape(parentElement.id));
      break;
    }
    current = parentElement;
  }
  return "body > " + parts.join(" > ");
}

export default function InlineContentBridge() {
  const [pagePath] = useState(() =>
    typeof window === "undefined" ? "/" : window.location.pathname
  );
  const query = trpc.pages.getInlineEdits.useQuery(
    { pagePath },
    { staleTime: 30_000, refetchOnWindowFocus: false }
  );
  const savedEdits = useMemo(
    () => (query.data ?? []) as InlineEdit[],
    [query.data]
  );

  useEffect(() => {
    savedEdits.forEach(applyEdit);
  }, [savedEdits]);

  useEffect(() => {
    const preview = new URLSearchParams(window.location.search).get("editor_preview") === "1" && window.parent !== window;
    if (!preview) return;

    const style = document.createElement("style");
    style.dataset.inlineEditorStyle = "true";
    style.textContent = [
      "[data-inline-editor-mode] [data-inline-editable='true']{cursor:text;outline-offset:3px;}",
      "[data-inline-editor-mode] [data-inline-editable='true']:hover{outline:2px dashed rgba(36,107,206,.78);}",
      "[data-inline-editor-mode] .ns-inline-selected{outline:3px solid #246bce!important;outline-offset:3px;}",
      "[data-inline-editor-mode] img:hover{outline:2px dashed rgba(36,107,206,.78);outline-offset:3px;cursor:pointer;}",
    ].join("");
    document.head.appendChild(style);
    document.body.dataset.inlineEditorMode = "true";

    const send = (type: string, payload: Record<string, unknown>) => {
      window.parent.postMessage({ type, ...payload }, window.location.origin);
    };
    const onClick = (event: MouseEvent) => {
      const raw = event.target instanceof Element ? event.target : null;
      if (!raw) return;
      const image = raw.closest("img");
      const linkOrButton = raw.closest("a,button");
      const textElement = raw.closest("h1,h2,h3,h4,h5,p,li,span,strong,em,label,small,figcaption,blockquote");
      const target = image ?? linkOrButton ?? textElement;
      if (!target || target.closest("[data-inline-editor-ui],script,style,svg")) return;
      event.preventDefault();
      event.stopPropagation();
      document.querySelectorAll(".ns-inline-selected").forEach(item => item.classList.remove("ns-inline-selected"));
      target.classList.add("ns-inline-selected");
      const selector = selectorFor(target);
      if (target instanceof HTMLImageElement) {
        send("newswindon-inline-selected", {
          selector,
          kind: "image",
          value: target.currentSrc || target.src,
          alt: target.alt,
          href: "",
          label: target.alt || "Imagen",
        });
        return;
      }
      const isLink = target instanceof HTMLAnchorElement;
      const value = target.textContent ?? "";
      if (target instanceof HTMLElement) {
        target.dataset.inlineEditable = "true";
        target.contentEditable = "true";
        target.spellcheck = true;
        target.focus();
      }
      send("newswindon-inline-selected", {
        selector,
        kind: isLink ? "href" : "text",
        value,
        href: isLink ? target.getAttribute("href") ?? "" : "",
        alt: "",
        label: value.trim().slice(0, 80) || target.tagName.toLowerCase(),
      });
    };
    const onInput = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || target.contentEditable !== "true") return;
      const selector = selectorFor(target);
      send("newswindon-inline-change", {
        selector,
        kind: "text",
        value: (target.textContent ?? "").slice(0, 5_000),
      });
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const data = event.data;
      if (!data || data.type !== "newswindon-inline-apply") return;
      if (typeof data.selector !== "string" || typeof data.kind !== "string" || typeof data.value !== "string") return;
      applyEdit({ selector: data.selector, kind: data.kind as InlineEditKind, value: data.value });
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("input", onInput, true);
    window.addEventListener("message", onMessage);
    send("newswindon-inline-ready", { pagePath });
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("input", onInput, true);
      window.removeEventListener("message", onMessage);
      style.remove();
      delete document.body.dataset.inlineEditorMode;
    };
  }, [pagePath]);

  return null;
}
