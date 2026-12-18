"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import type { HeroReelSlide } from "@/lib/hero-reel";

const PAUSE_KEY = "fano-hero-video-paused";
/** How long a property without its own film stays on screen, drifting */
const STILL_MS = 7000;

// Full-screen films under a muted wash that deepens toward the bottom third. The hero plays the
// Featured properties in turn (lib/hero-reel.ts), cross-fading, and names the one on screen.
// One headline, one sentence, two text links.
export function LuxHero({ slides }: { slides: HeroReelSlide[] }) {
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const sectionRef = useRef<HTMLElement>(null);
  const activeRef = useRef(0);
  const elapsedRef = useRef(0);
  const shownRef = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  /** Slide whose picture is on screen; null until the reel starts */
  const [shown, setShown] = useState<number | null>(null);
  const [previous, setPrevious] = useState<number | null>(null);
  const [filmOn, setFilmOn] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const many = slides.length > 1;

  const ensureSrc = useCallback(
    (i: number) => {
      const video = videoRefs.current[i];
      const src = slides[i]?.video;
      if (video && src && !video.getAttribute("src")) {
        video.src = src;
        video.load();
      }
    },
    [slides],
  );

  const playSlide = useCallback(
    (i: number) => {
      // Stop whatever else is running so only one film decodes at a time
      videoRefs.current.forEach((v, j) => {
        if (v && j !== i) v.pause();
      });
      activeRef.current = i;
      elapsedRef.current = 0;
      setActive(i);
      setProgress(0);
      setRunning(true);
      if (shownRef.current !== i) setPrevious(shownRef.current);
      shownRef.current = i;
      setShown(i);
      const video = videoRefs.current[i];
      if (!slides[i]?.video || !video) return;
      ensureSrc(i);
      video.currentTime = 0;
      void video.play().catch((err: unknown) => {
        // Autoplay blocked (e.g. iOS Low Power Mode): show Play, but don't save it as the visitor's choice
        if (err instanceof DOMException && err.name === "NotAllowedError") setPaused(true);
      });
    },
    [slides, ensureSrc],
  );

  const next = useCallback(() => playSlide((activeRef.current + 1) % slides.length), [playSlide, slides.length]);

  useEffect(() => {
    const videos = videoRefs.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let storedPaused = false;
    try {
      storedPaused = localStorage.getItem(PAUSE_KEY) === "1";
    } catch {}
    let timer: ReturnType<typeof setTimeout>;
    const load = () => {
      if (reducedMotion.matches || connection?.saveData) return;
      if (storedPaused) {
        setRunning(true);
        shownRef.current = 0;
        setShown(0);
        setPaused(true);
        return;
      }
      timer = setTimeout(() => playSlide(0), 250);
    };
    // Turning on Reduce Motion mid-visit stops the reel and returns to the still
    const onMotionChange = () => {
      if (!reducedMotion.matches) return;
      clearTimeout(timer);
      videos.forEach((v) => v?.pause());
      setFilmOn(null);
      setPaused(true);
    };
    reducedMotion.addEventListener("change", onMotionChange);
    if (document.readyState === "complete") load();
    else window.addEventListener("load", load, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", load);
      reducedMotion.removeEventListener("change", onMotionChange);
      videos.forEach((v) => v?.pause());
    };
  }, [playSlide]);

  // A property without its own film: hold its photo for STILL_MS, then move on
  const activeIsStill = !slides[active]?.video;
  useEffect(() => {
    if (!running || paused || !activeIsStill || !many) return;
    const tick = 100;
    const id = setInterval(() => {
      elapsedRef.current += tick;
      setProgress(Math.min(1, elapsedRef.current / STILL_MS));
      if (elapsedRef.current >= STILL_MS) next();
    }, tick);
    return () => clearInterval(id);
  }, [running, paused, activeIsStill, many, active, next]);

  const onTimeUpdate = (i: number) => {
    const video = videoRefs.current[i];
    if (!video || i !== activeRef.current || !video.duration) return;
    const p = video.currentTime / video.duration;
    setProgress(p);
    // Fetch the next film halfway through this one, so the cut has no wait
    if (p > 0.5 && many) {
      const n = (i + 1) % slides.length;
      const nv = videoRefs.current[n];
      if (nv) {
        nv.preload = "auto";
        ensureSrc(n);
      }
    }
  };

  const togglePaused = () => {
    const nextPaused = !paused;
    setPaused(nextPaused);
    try {
      localStorage.setItem(PAUSE_KEY, nextPaused ? "1" : "0");
    } catch {}
    const i = activeRef.current;
    const video = videoRefs.current[i];
    if (!slides[i]?.video || !video) return;
    if (nextPaused) {
      video.pause();
    } else {
      ensureSrc(i);
      void video.play().catch(() => setPaused(true));
    }
  };

  const jumpTo = (i: number) => {
    setPaused(false);
    playSlide(i);
  };

  // Lets the floating seller CTA step back to an outline while the hero's own CTA is on screen
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      document.body.toggleAttribute("data-hero-in-view", entry?.isIntersecting ?? false);
    });
    observer.observe(section);
    return () => {
      observer.disconnect();
      document.body.removeAttribute("data-hero-in-view");
    };
  }, []);

  const slide = slides[active]!;
  const visible = shown ?? 0;

  return (
    <section ref={sectionRef} className="relative isolate flex min-h-[100svh] items-end overflow-hidden bg-lx-page" aria-label="Fano Properties, Dubai">
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        {slides.map((s, i) => {
          const drifting = running && !s.video && (i === shown || i === previous);
          return (
            <div
              key={s.key}
              className="absolute inset-0 overflow-hidden transition-opacity duration-[1200ms]"
              style={{ opacity: i === visible ? 1 : 0 }}
            >
              {/* The photo: a film's poster, or the property's cover drifting slowly */}
              {(i === 0 || running) && (
                <Image
                  src={s.image}
                  alt=""
                  fill
                  priority={i === 0}
                  fetchPriority={i === 0 ? "high" : undefined}
                  sizes="100vw"
                  unoptimized={s.unoptimized}
                  className={`lx-hero-film object-cover${drifting ? " lx-drift" : ""}`}
                  style={drifting && paused ? { animationPlayState: "paused" } : undefined}
                />
              )}
              {s.video && (
                <video
                  ref={(el) => {
                    videoRefs.current[i] = el;
                  }}
                  muted
                  loop={!many}
                  playsInline
                  preload="none"
                  tabIndex={-1}
                  className="lx-hero-film absolute inset-0 h-full w-full object-cover transition-opacity duration-[1200ms]"
                  style={{ opacity: filmOn === i ? 1 : 0 }}
                  onPlaying={() => {
                    if (i === activeRef.current) setFilmOn(i);
                  }}
                  onTimeUpdate={() => onTimeUpdate(i)}
                  onEnded={() => {
                    if (i === activeRef.current) next();
                  }}
                  onError={() => {
                    // A missing or broken film falls back to the photo, and the reel moves on
                    if (i === activeRef.current && many) next();
                  }}
                />
              )}
            </div>
          );
        })}
        <div className="lx-veil absolute inset-0" />
        <div className="lx-veil-top absolute inset-x-0 top-0 h-40" />
      </div>

      {/* Top-right caption */}
      <p className="lx-rise absolute right-5 top-24 hidden font-label text-[10px] font-semibold uppercase tracking-[0.24em] text-lx-text/60 sm:right-8 lg:right-12 lg:top-28 lg:block">
        Business Bay · Dubai · RERA 49852
      </p>

      <div className="container-site relative z-10 grid pb-28 pt-64 sm:pt-72 lg:grid-cols-12">
        <div className="lg:col-span-8 xl:col-span-7">
          <p className="lx-rise font-sans text-[12px] font-medium uppercase tracking-[2.5px] text-lx-gold">Dubai&rsquo;s finest addresses, by introduction</p>
          <h1 className="lx-rise lx-rise-1 mt-3 font-display font-bold uppercase leading-none text-lx-text">
            {/* FANO in beige; the rest steps back to espresso */}
            <span className="block text-[clamp(44px,5.6vw,72px)] tracking-[0.02em]" style={{ color: "var(--lx-hero-fano)", textShadow: "0 2px 3px rgba(43, 37, 32, .22), 0 0 24px rgba(43, 37, 32, .12)" }}>Fano</span>
            <span className="mt-2 block text-[clamp(18px,2.2vw,28px)] tracking-[0.32em] text-lx-text">Properties</span>
          </h1>
          <p className="lx-rise lx-rise-1 mt-4 font-display text-[clamp(18px,1.9vw,24px)] font-normal italic leading-snug text-lx-text/75">
            Real Estate. Real Relationships.
          </p>
          <p className="lx-rise lx-rise-2 mt-4 max-w-[420px] text-[16px] leading-[1.6] text-lx-text/80">
            A Business Bay advisory for the homes and office floors that are sold before they are listed.
          </p>
          <div className="lx-rise lx-rise-3 mt-7 flex flex-wrap items-center gap-x-5 gap-y-4">
            <Link href="/properties" className="btn-gold">View the Collection</Link>
            <Link href="/agents" className="lx-underline">Speak to an Advisor</Link>
          </div>
          {/* Trust line: the licence and the office, both real */}
          <p className="lx-rise lx-rise-3 mt-6 font-label text-[10px] font-semibold uppercase tracking-[0.24em] text-lx-text/60">
            RERA 49852 · Churchill Executive Tower, Business Bay
          </p>
        </div>
      </div>

      {/* The featured property on screen: its name in solid type, top centre, with a bar per property */}
      {running && many && (
        <div className="pointer-events-none absolute inset-x-0 top-[92px] z-20 flex justify-center px-5 sm:top-[104px]">
          <div
            key={active}
            className="lx-reel-caption pointer-events-auto w-full max-w-[560px] text-center text-lx-text"
          >
            <p className="font-label text-[10px] font-semibold uppercase tracking-[0.28em] text-lx-gold">Featured property</p>
            <p className="mt-2 line-clamp-2 font-display text-[24px] font-semibold leading-[1.1] sm:text-[34px]">{slide.name}</p>
            <div className="mt-2 flex items-center justify-center gap-3 text-[13px]">
              <span className="truncate font-medium">{slide.area}</span>
              {slide.href && (
                <Link
                  href={slide.href}
                  className="shrink-0 whitespace-nowrap border-b border-lx-gold pb-0.5 font-label text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors hover:text-lx-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lx-gold"
                  aria-label={`View property: ${slide.name}`}
                >
                  View <ArrowUpRight className="inline h-3 w-3 align-[-1px]" aria-hidden="true" />
                </Link>
              )}
            </div>
            <div className="mx-auto mt-2 flex max-w-[300px] gap-1.5" role="group" aria-label="Featured properties">
              {slides.map((s, i) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => jumpTo(i)}
                  aria-label={`Show ${s.name}`}
                  aria-current={i === active ? "true" : undefined}
                  className="group flex h-6 flex-1 items-center focus-visible:outline-none"
                >
                  <span className="relative block h-[2px] w-full overflow-hidden bg-lx-text/25 group-focus-visible:ring-2 group-focus-visible:ring-lx-gold">
                    <span
                      className="absolute inset-y-0 left-0 bg-lx-gold"
                      style={{ width: i < active ? "100%" : i === active ? `${progress * 100}%` : "0%" }}
                    />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Pause control for the moving background (WCAG 2.2.2) */}
      {running && (
        <div className="container-site pointer-events-none absolute inset-x-0 bottom-6 z-10 sm:bottom-8">
          <button
            type="button"
            onClick={togglePaused}
            aria-pressed={paused}
            aria-label="Pause background video"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-lx-gold/40 bg-lx-raised/70 text-lx-text/80 backdrop-blur-sm transition-colors hover:border-lx-gold hover:text-lx-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lx-gold"
          >
            {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      )}

      {/* Scroll cue */}
      <div className="absolute bottom-28 right-6 hidden flex-col items-center gap-3 lg:right-12 lg:flex" aria-hidden="true">
        <span className="font-label text-[9px] uppercase tracking-[0.3em] text-lx-text/50 [writing-mode:vertical-rl]">Scroll</span>
        <span className="lx-scroll-line block h-14 w-px bg-lx-gold" />
      </div>
    </section>
  );
}
