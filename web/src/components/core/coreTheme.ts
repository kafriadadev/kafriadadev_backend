import type { CSSProperties } from "react";

/** Shared visual tokens for the CORE web app. Keep screen components token based. */
export const CORE_THEME = {
  colors: {
    forest: "#0B3D1E",
    primary: "#1E7B3A",
    highlight: "#7CC28F",
    red: "#D7261E",
    gold: "#E9B949",
    ink: "#0E1A12",
    paper: "#F6F8F5",
    muted: "#55635A",
    line: "rgb(14 26 18 / 10%)",
    glass: "rgb(255 255 255 / 55%)",
    glassLine: "rgb(255 255 255 / 72%)",
  },
  layout: {
    cardRadius: 20,
    navRadius: 26,
    pillRadius: 999,
    pageWidth: 1160,
    screenPadding: 16,
    touchTarget: 44,
    cardBlur: 24,
    navBlur: 32,
  },
  shadows: {
    card: "0 14px 42px rgb(8 35 17 / 9%)",
  },
} as const;

export const CORE_THEME_STYLE = {
  "--core-forest": CORE_THEME.colors.forest,
  "--core-primary": CORE_THEME.colors.primary,
  "--core-highlight": CORE_THEME.colors.highlight,
  "--core-red": CORE_THEME.colors.red,
  "--core-gold": CORE_THEME.colors.gold,
  "--core-ink": CORE_THEME.colors.ink,
  "--core-paper": CORE_THEME.colors.paper,
  "--core-muted": CORE_THEME.colors.muted,
  "--core-line": CORE_THEME.colors.line,
  "--core-glass": CORE_THEME.colors.glass,
  "--core-glass-line": CORE_THEME.colors.glassLine,
  "--core-radius": `${CORE_THEME.layout.cardRadius}px`,
  "--core-nav-radius": `${CORE_THEME.layout.navRadius}px`,
  "--core-pill": `${CORE_THEME.layout.pillRadius}px`,
  "--core-card-blur": `${CORE_THEME.layout.cardBlur}px`,
  "--core-nav-blur": `${CORE_THEME.layout.navBlur}px`,
  "--core-shadow": CORE_THEME.shadows.card,
} as CSSProperties;
