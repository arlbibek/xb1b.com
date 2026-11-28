"use client";

import { useEffect, useState, type ReactNode } from "react";

/** `page` is a template: "{n}" and "{of}" are replaced (functions cannot cross to a client component). */
type Labels = { region: string; page: string; pause: string; play: string };
const fill = (t: string, n: number, of: number) => t.replace("{n}", String(n)).replace("{of}", String(of));

/**
 * Two project cards at a time (one on phones), cross-fading through the rest.
 * Every page is stacked in one grid cell so the height never jumps. Pauses on
 * hover, focus, a hidden tab, or the pause button; stays put under reduced
 * motion. Pages wrap, so an odd count still fills both slots.
 */
export function ProjectCarousel({ slides, labels, interval = 5000 }: { slides: ReactNode[]; labels: Labels; interval?: number }) {
  const [perPage, setPerPage] = useState(2);
  const [page, setPage] = useState(0);
  const [hold, setHold] = useState(false);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 600px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { setPerPage(narrow.matches ? 1 : 2); setStill(reduce.matches); };
    sync();
    narrow.addEventListener("change", sync);
    reduce.addEventListener("change", sync);
    return () => { narrow.removeEventListener("change", sync); reduce.removeEventListener("change", sync); };
  }, []);

  const pages = Math.max(1, Math.ceil(slides.length / perPage));
  const current = page % pages;

  useEffect(() => {
    if (hold || paused || still || pages < 2) return;
    const id = window.setInterval(() => { if (!document.hidden) setPage((p) => (p + 1) % pages); }, interval);
    return () => window.clearInterval(id);
  }, [hold, paused, still, pages, interval]);

  return (
    <div
      className="pcarousel"
      role="region"
      aria-roledescription="carousel"
      aria-label={labels.region}
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setHold(false); }}
    >
      <div className="pcarousel__stage">
        {Array.from({ length: pages }, (_, i) => (
          <div
            key={i}
            className="pgrid pcarousel__page"
            data-active={i === current || undefined}
            aria-hidden={i !== current}
            inert={i !== current}
            role="group"
            aria-roledescription="slide"
            aria-label={fill(labels.page, i + 1, pages)}
          >
            {Array.from({ length: Math.min(perPage, slides.length) }, (_, j) => (
              <div key={j} className="pcarousel__slot">{slides[(i * perPage + j) % slides.length]}</div>
            ))}
          </div>
        ))}
      </div>
      {pages > 1 && (
        <div className="pcarousel__controls">
          <div className="pcarousel__dots">
            {Array.from({ length: pages }, (_, i) => (
              <button
                key={i}
                type="button"
                className="pcarousel__dot"
                aria-label={fill(labels.page, i + 1, pages)}
                aria-current={i === current || undefined}
                onClick={() => setPage(i)}
              />
            ))}
          </div>
          {!still && (
            <button type="button" className="pcarousel__toggle" onClick={() => setPaused((v) => !v)} aria-label={paused ? labels.play : labels.pause}>
              <svg viewBox="0 0 12 12" width="10" height="10" fill="currentColor" aria-hidden="true">
                {paused ? <path d="M3.5 2.2v7.6L9.8 6z" /> : <><rect x="3" y="2.5" width="2" height="7" rx="0.6" /><rect x="7" y="2.5" width="2" height="7" rx="0.6" /></>}
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
