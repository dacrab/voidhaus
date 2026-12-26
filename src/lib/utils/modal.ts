import { MOTION, panelTransition } from "./motion.js";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

function trapFocus(container: HTMLElement, event: KeyboardEvent): void {
  if (event.key !== "Tab") return;
  const focusable = [...container.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const first = focusable[0];
  const last = focusable.at(-1);
  if (!(first && last)) return;

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

export function createModal() {
  let previousFocus: HTMLElement | null = null;
  let previousOverflow = "";

  function open(panel?: HTMLElement): void {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (panel) {
      requestAnimationFrame(() => panel.querySelector<HTMLElement>(FOCUSABLE)?.focus());
    }
  }

  function close(): void {
    document.body.style.overflow = previousOverflow;
    previousFocus?.focus();
  }

  function handleKeydown(panel: HTMLElement | undefined, event: KeyboardEvent): boolean {
    if (!panel) return false;
    if (event.key === "Escape") {
      event.preventDefault();
      return true;
    }
    trapFocus(panel, event);
    return false;
  }

  return { open, close, handleKeydown };
}

/** Cart drawer: enters from the right, exits back to the right. */
export function slidePanel(_: Element, _options: unknown, intro = true) {
  return panelTransition(intro, MOTION.panel, (t) => `transform:translateX(${(1 - t) * 100}%)`);
}

/** Centred dialog: rises and settles from 98% scale. */
export function centrePanel(_: Element, _options: unknown, intro = true) {
  return panelTransition(
    intro,
    MOTION.panel,
    (t) => `opacity:${t}; transform:translate3d(0, ${(1 - t) * 0.75}rem, 0) scale(${0.98 + t * 0.02})`,
  );
}
