"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  id: string;
  label: string;
  count?: string;
}

interface TabsProps {
  items: readonly TabItem[];
  value: string;
  onValueChange: (id: string) => void;
  /** Id prefix so several tab groups can coexist on one page. */
  idPrefix: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Minimal accessible tabs: roving tabindex with Arrow/Home/End keys, matching
 * the WAI-ARIA tabs pattern. Panels are rendered by the caller inside `children`
 * using `tabPanelProps` from `getTabPanelProps`.
 */
export function Tabs({
  items,
  value,
  onValueChange,
  idPrefix,
  className,
  children,
}: TabsProps) {
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);

  function focusTab(index: number) {
    const item = items[index];
    if (!item) return;
    onValueChange(item.id);
    refs.current[index]?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const current = items.findIndex((item) => item.id === value);
    if (current < 0) return;
    const last = items.length - 1;
    const next =
      event.key === "ArrowRight"
        ? current === last
          ? 0
          : current + 1
        : event.key === "ArrowLeft"
          ? current === 0
            ? last
            : current - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : -1;
    if (next < 0) return;
    event.preventDefault();
    focusTab(next);
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        role="tablist"
        onKeyDown={onKeyDown}
        className={cn(
          "flex flex-wrap gap-1.5 rounded-xl bg-muted/65 p-1.5 sm:flex-nowrap sm:gap-1 sm:rounded-none sm:border-b sm:border-border sm:bg-transparent sm:p-0",
          className,
        )}
      >
        {items.map((item, index) => {
          const selected = item.id === value;
          return (
            <button
              key={item.id}
              ref={(node) => {
                refs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`${idPrefix}-tab-${item.id}`}
              aria-label={item.count === undefined ? undefined : `${item.label} ${item.count}`}
              aria-selected={selected}
              aria-controls={`${idPrefix}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onValueChange(item.id)}
              className={cn(
                "inline-flex min-h-11 grow items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-center text-xs font-semibold leading-tight transition-[background-color,color,box-shadow,border-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:grow-0 sm:shrink-0 sm:gap-2 sm:rounded-none sm:rounded-t-md sm:px-3.5 sm:text-sm sm:font-medium",
                selected
                  ? "bg-primary text-primary-foreground shadow-[var(--control-shadow)] sm:border-b-2 sm:border-primary sm:bg-transparent sm:text-foreground sm:shadow-none"
                  : "bg-card/85 text-muted-foreground hover:bg-card hover:text-foreground sm:bg-transparent sm:hover:bg-transparent",
              )}
            >
              {item.label}
              {item.count !== undefined && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums",
                    selected
                      ? "bg-primary-foreground/20 text-primary-foreground sm:bg-secondary sm:text-secondary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {children}
    </div>
  );
}

/** Props for the panel element that belongs to a tab. */
export function getTabPanelProps(idPrefix: string, id: string, active: boolean) {
  return {
    role: "tabpanel" as const,
    id: `${idPrefix}-panel-${id}`,
    "aria-labelledby": `${idPrefix}-tab-${id}`,
    hidden: !active,
    tabIndex: 0,
  };
}
