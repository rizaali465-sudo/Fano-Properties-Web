"use client";

import { useEffect } from "react";

// A watery click: soft gold rings spread from wherever the visitor taps, plus a light splash inside the pressed button.
const SPLASH_TARGETS =
  ".btn-gold, .btn-gold-outline, .lx-app-outline, .lx-map-btn, .lx-map-chip, .theme-tg";

export function WaterRipple() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const layer = document.createElement("div");
    layer.className = "wr-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;

      const drop = document.createElement("span");
      drop.className = "wr-drop";
      drop.style.left = `${e.clientX}px`;
      drop.style.top = `${e.clientY}px`;
      drop.innerHTML = "<i></i><i></i><i></i>";
      layer.appendChild(drop);
      window.setTimeout(() => drop.remove(), 1100);

      const origin = e.target instanceof Element ? e.target : null;
      const target = origin?.closest<HTMLElement>(SPLASH_TARGETS);
      if (!target || target.closest(".wr-off")) return;

      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2.2;
      const splash = document.createElement("span");
      splash.className = "wr-splash";
      splash.style.width = `${size}px`;
      splash.style.height = `${size}px`;
      splash.style.left = `${e.clientX - rect.left - size / 2}px`;
      splash.style.top = `${e.clientY - rect.top - size / 2}px`;
      target.classList.add("wr-host");
      target.appendChild(splash);
      window.setTimeout(() => splash.remove(), 750);
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      layer.remove();
    };
  }, []);

  return null;
}
