"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import { NavIcon } from "@/components/shell/nav-icon";
import { isWorkspaceNavActive, type NavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export const mobileNavItemClass =
  "relative z-10 flex min-h-12 min-w-0 items-center justify-center gap-1.5 rounded-full px-1.5 py-1 text-xs leading-tight font-medium text-muted-foreground outline-offset-[-2px] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring motion-safe:transition-colors";

export const activeDockIconClass = "fill-[color-mix(in_srgb,currentColor_24%,transparent)]";

interface MobileWorkspaceNavProps {
  items: readonly NavItem[];
  pathname: string;
  moreActive: boolean;
  children: ReactNode;
}

export function MobileWorkspaceNav({ items, pathname, moreActive, children }: MobileWorkspaceNavProps) {
  const activeItem = items.findIndex(({ href }) => isWorkspaceNavActive(pathname, href));
  const activeIndex = activeItem >= 0 ? activeItem : moreActive ? items.length : -1;
  const slotCount = items.length + 1;
  const activeWeight = 1.85;
  const target = Math.max(activeIndex, 0) * (100 / activeWeight);
  const reducedMotion = useReducedMotion();

  // One highlight follows the expanding active cell.
  const position = useSpring(target, { stiffness: 360, damping: 34, mass: 0.9 });
  const velocity = useVelocity(position);
  const x = useTransform(position, (value) => `${value}%`);
  const stretch = useTransform(velocity, (value) => 1 + Math.min(Math.abs(value) / 8_500, 0.14));
  useEffect(() => {
    if (reducedMotion) position.jump(target);
    else if (activeIndex >= 0) position.set(target);
  }, [activeIndex, position, reducedMotion, target]);
  const markerClass = cn(
    "pointer-events-none absolute inset-y-0 left-0 rounded-full bg-secondary",
    activeIndex < 0 && "opacity-0",
  );
  const markerWidth = `${(100 * activeWeight) / (slotCount - 1 + activeWeight)}%`;
  const columns = Array.from({ length: slotCount }, (_, index) =>
    `minmax(44px,${index === activeIndex ? activeWeight : 1}fr)`,
  ).join(" ");

  return (
    <nav
      aria-label="Navigasi bawah mobile"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[calc(env(safe-area-inset-bottom)+0.5rem)] md:hidden"
    >
      <div className="pointer-events-auto mx-auto max-w-md rounded-full border border-border bg-card p-1.5 shadow-[var(--control-shadow)]">
        <div className="relative isolate grid motion-safe:transition-[grid-template-columns] motion-safe:duration-300 motion-safe:ease-out" style={{ gridTemplateColumns: columns }}>
          <span
            aria-hidden="true"
            className={cn(markerClass, "hidden motion-reduce:block")}
            style={{ width: markerWidth, transform: `translateX(${target}%)` }}
          />
          <motion.span
            aria-hidden="true"
            className={cn(markerClass, "hidden motion-safe:block motion-safe:transition-opacity")}
            style={{ width: markerWidth, x, scaleX: stretch }}
          />
          {items.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={index === activeItem ? "page" : undefined}
              className={cn(mobileNavItemClass, index === activeItem && "font-semibold text-primary")}
            >
              <NavIcon iconKey={item.iconKey} className={cn("size-[19px] shrink-0", index === activeItem && activeDockIconClass)} />
              <span className={index === activeItem ? "min-w-0 truncate" : "sr-only"}>{item.label}</span>
            </Link>
          ))}
          {children}
        </div>
      </div>
    </nav>
  );
}
