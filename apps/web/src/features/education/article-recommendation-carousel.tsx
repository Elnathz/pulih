"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ArticleRecommendationCarousel({ children }: { children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const trackId = useId();
  const [edges, setEdges] = useState({ previous: false, next: false });

  useEffect(() => {
    const list = track.current;
    if (!list) return;

    const measure = () => {
      const previous = list.scrollLeft > 1;
      const next = list.scrollWidth - list.clientWidth - list.scrollLeft > 1;
      setEdges((current) => current.previous === previous && current.next === next
        ? current
        : { previous, next });
    };

    measure();
    list.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(list);
    if (list.firstElementChild) observer?.observe(list.firstElementChild);

    return () => {
      list.removeEventListener("scroll", measure);
      observer?.disconnect();
    };
  }, [children]);

  const canScroll = edges.previous || edges.next;
  const scrollCard = (direction: -1 | 1) => {
    const list = track.current;
    const first = list?.firstElementChild;
    const second = first?.nextElementSibling;
    if (!list || !first || !second) return;

    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    list.scrollBy({ left: step * direction, behavior: "instant" });
  };

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h2 id="bacaan-berikutnya" className="text-xl font-semibold">Bacaan berikutnya</h2>
        {canScroll ? (
          <div className="flex shrink-0 gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Artikel rekomendasi sebelumnya"
              aria-controls={trackId}
              aria-disabled={!edges.previous}
              className="aria-disabled:cursor-default aria-disabled:opacity-50"
              onClick={() => {
                if (edges.previous) scrollCard(-1);
              }}
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Artikel rekomendasi berikutnya"
              aria-controls={trackId}
              aria-disabled={!edges.next}
              className="aria-disabled:cursor-default aria-disabled:opacity-50"
              onClick={() => {
                if (edges.next) scrollCard(1);
              }}
            >
              <ArrowRight size={18} aria-hidden="true" />
            </Button>
          </div>
        ) : null}
      </div>
      <ul
        ref={track}
        id={trackId}
        aria-label="Artikel rekomendasi"
        tabIndex={canScroll ? 0 : undefined}
        className="grid grid-cols-1 gap-3.5 p-1 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring motion-safe:scroll-smooth sm:grid-flow-col sm:grid-cols-none sm:auto-cols-[46%] sm:snap-x sm:snap-mandatory sm:gap-4 sm:overflow-x-auto sm:overscroll-x-contain sm:scroll-px-1 lg:auto-cols-[calc((100%_-_2rem)/3)]"
      >
        {children}
      </ul>
    </>
  );
}
