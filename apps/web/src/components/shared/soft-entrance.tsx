"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, inView } from "motion/react";

export function softEnter(element: HTMLElement | null) {
  if (!element || !element.getClientRects().length || typeof window.matchMedia !== "function") {
    return;
  }

  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (preference.matches) return;

  const animation = animate(
    element,
    { opacity: [0.9, 1], transform: ["translateY(4px)", "translateY(0px)"] },
    { duration: 0.18, ease: "easeOut" },
  );
  const handlePreferenceChange = (event: MediaQueryListEvent) => {
    if (event.matches) animation.cancel();
  };
  preference.addEventListener("change", handlePreferenceChange);

  return () => {
    preference.removeEventListener("change", handlePreferenceChange);
    animation.cancel();
  };
}

export function SoftEntrance({ children, className, whenVisible = false }: {
  children: ReactNode;
  className?: string;
  whenVisible?: boolean;
}) {
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = content.current;
    if (!whenVisible || !element || typeof IntersectionObserver === "undefined") return softEnter(element);

    let stopAnimation: (() => void) | undefined;
    const stopObserving = inView(element, () => { stopAnimation = softEnter(element); }, { amount: 0.2 });
    return () => {
      stopObserving();
      stopAnimation?.();
    };
  }, [whenVisible]);

  return <div ref={content} className={className}>{children}</div>;
}

export function SoftDisclosure({
  summary,
  children,
  className,
  contentClassName,
}: {
  summary: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) return softEnter(content.current);
  }, [open]);

  return (
    <details className={className} onToggle={(event) => setOpen(event.currentTarget.open)}>
      {summary}
      <div ref={content} className={contentClassName}>
        {children}
      </div>
    </details>
  );
}
