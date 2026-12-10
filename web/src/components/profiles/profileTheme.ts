export const PROFILE_THEME = {
  colors: {
    forest: "#0B3D1E",
    primary: "#1E7B3A",
    highlight: "#7CC28F",
    cta: "#D7261E",
    gold: "#E9B949",
    ink: "#0E1A12",
    paper: "#F6F8F5",
    white: "#FFFFFF",
    glass: "rgb(255 255 255 / 12%)",
    glassBorder: "rgb(255 255 255 / 28%)",
    glassStrong: "rgb(10 31 18 / 76%)",
    shadow: "rgb(0 0 0 / 32%)",
    shadowDeep: "rgb(0 0 0 / 40%)",
    whiteSoft: "rgb(246 248 245 / 72%)",
    whiteMuted: "rgb(246 248 245 / 64%)",
    whiteFaint: "rgb(246 248 245 / 32%)",
    whiteGlow: "rgb(255 255 255 / 22%)",
    forestDeep: "#071F11",
    forestNight: "#07170D",
    forestShade: "#082916",
    forestMid: "#164C28",
    forestEdge: "#0B321A",
    darkGlass: "rgb(5 22 12 / 70%)",
    darkShade: "rgb(3 18 9 / 25%)",
  },
  sports: {
    Football: "#1E7B3A",
    Basketball: "#B5532A",
    Athletics: "#A8301F",
    Volleyball: "#1E5FA8",
    Tennis: "#2D6E8A",
  },
  motion: {
    springStiffness: 260,
    springDamping: 26,
    doorDuration: 1000,
    contentDelay: 80,
    tiltX: 18,
    tiltY: 22,
    counterDuration: 1000,
  },
  layout: {
    bannerHeight: 250,
    cardRadius: 20,
    navRadius: 26,
    tapTarget: 44,
    glassBlur: 24,
    navBlur: 32,
    pillRadius: 999,
    sectionRadius: 16,
    portraitRadius: 50,
  },
} as const;

export type ProfileSport = keyof typeof PROFILE_THEME.sports;
export type ProfileType = "Player" | "Coach" | "Team" | "Club" | "Organisation";

export const PROFILE_SPORTS = ["All", "Football", "Basketball", "Athletics", "Volleyball", "Tennis"] as const;
export type SportFilter = (typeof PROFILE_SPORTS)[number];

export function sportAccent(sport: string) {
  return PROFILE_THEME.sports[sport as ProfileSport] ?? PROFILE_THEME.colors.primary;
}
