"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    __kafriadaHydrated?: boolean;
  }
}

/** Signals optional DOM-only enhancements after React has hydrated the page. */
export function HydrationReady() {
  useEffect(() => {
    window.__kafriadaHydrated = true;
    window.dispatchEvent(new Event("kafriada:hydrated"));
  }, []);

  return null;
}
