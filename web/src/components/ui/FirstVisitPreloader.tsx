"use client";

import { useEffect, useState, type CSSProperties } from "react";

declare global {
  interface Window {
    preloader?: { stop: () => void };
  }
}

const STORAGE_KEY = "kafriada:first-visit:v1";
const DRAW_TIME = 2200;
const HOLD_TIME = 700;
const FADE_TIME = 600;

/** Runs after hydration so the animation never mutates React's server HTML. */
export function FirstVisitPreloader() {
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY)) return;
    } catch {
      // If storage is unavailable, skip the optional animation.
      return;
    }

    const previousOverflow = document.body.style.overflow;
    let finishTimer = 0;
    let removeTimer = 0;
    let finished = false;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    setVisible(true);
    document.body.style.overflow = "hidden";

    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(finishTimer);
      setExiting(true);
      try {
        window.localStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // The animation still ends even if the browser declines storage.
      }
      removeTimer = window.setTimeout(() => {
        document.body.style.overflow = previousOverflow;
        if (window.preloader?.stop === finish) delete window.preloader;
        setVisible(false);
      }, FADE_TIME);
    };

    window.preloader = { stop: finish };

    if (reduceMotion) {
      finishTimer = window.setTimeout(finish, 450);
    } else {
      finishTimer = window.setTimeout(finish, DRAW_TIME + HOLD_TIME);
    }

    return () => {
      window.clearTimeout(finishTimer);
      window.clearTimeout(removeTimer);
      document.body.style.overflow = previousOverflow;
      if (window.preloader?.stop === finish) delete window.preloader;
    };
  }, []);

  if (!visible) return null;

  return (
    <div className={`first-visit-preloader is-visible${exiting ? " is-exiting" : " is-playing"}`}>
      <svg className="first-visit-preloader__logo" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="KAFRIADA NET">
        <circle className="first-visit-preloader__shape first-visit-preloader__shape--green" pathLength="1" cx="265" cy="102" r="36" style={{ "--draw-delay": "0s" } as CSSProperties} />
        <path className="first-visit-preloader__shape first-visit-preloader__shape--green" pathLength="1" style={{ "--draw-delay": ".2s" } as CSSProperties} d="M125 160 Q290 150 425 90 Q370 190 265 225 Q190 240 125 160 Z" />
        <path className="first-visit-preloader__shape first-visit-preloader__shape--black" pathLength="1" style={{ "--draw-delay": ".4s" } as CSSProperties} d="M190 240 L300 245 Q290 290 265 300 Q320 300 330 305 Q250 345 85 420 Q130 300 190 240 Z" />
        <path className="first-visit-preloader__shape first-visit-preloader__shape--red" pathLength="1" style={{ "--draw-delay": ".6s" } as CSSProperties} d="M300 245 Q400 240 420 300 Q410 350 380 378 Q355 360 352 340 Q345 320 330 305 Q320 300 265 300 Q290 290 300 245 Z" />
        <path className="first-visit-preloader__shape first-visit-preloader__shape--black" pathLength="1" style={{ "--draw-delay": ".8s" } as CSSProperties} d="M355 340 Q360 365 345 385 Q260 420 140 445 Q230 400 300 365 Q335 350 355 340 Z" />
      </svg>

    </div>
  );
}
