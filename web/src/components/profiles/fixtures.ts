import type { ProfileSport, ProfileType } from "./profileTheme";

export type ProfileFixture = {
  id: string;
  type: ProfileType;
  sport: ProfileSport;
  name: string;
  subline: string;
  initials: string;
  tags: string[];
  stats: { label: string; value: number }[];
  sections: { icon: "profile" | "stats" | "history" | "verify" | "team" | "plan" | "tactics" | "certificate"; label: string; meta: string }[];
};

/** Local presentation fixtures; real account and API routes remain separate. */
export const PROFILE_FIXTURES: ProfileFixture[] = [
  {
    id: "amina-yusuf", type: "Player", sport: "Football", name: "Amina Yusuf", subline: "Forward · Kano, Nigeria", initials: "AY", tags: ["Verified", "Forward", "U21"],
    stats: [{ label: "Appearances", value: 47 }, { label: "Goals", value: 18 }, { label: "Assists", value: 9 }],
    sections: [{ icon: "profile", label: "My Profile", meta: "Identity and playing details" }, { icon: "stats", label: "Statistics and Achievements", meta: "Season record · 2025–26" }, { icon: "history", label: "Career History", meta: "3 clubs · 6 seasons" }, { icon: "verify", label: "Verification", meta: "Identity checked" }],
  },
  {
    id: "tunde-musa", type: "Coach", sport: "Football", name: "Tunde Musa", subline: "Head coach · Kano, Nigeria", initials: "TM", tags: ["Licensed", "Youth development", "8 seasons"],
    stats: [{ label: "Sessions", value: 34 }, { label: "Wins", value: 19 }, { label: "Players", value: 26 }],
    sections: [{ icon: "plan", label: "Session Plans", meta: "12 plans · 4 upcoming" }, { icon: "tactics", label: "Tactics Board", meta: "Saved team shapes" }, { icon: "team", label: "My Squad", meta: "26 active players" }, { icon: "certificate", label: "Certificates", meta: "2 coaching awards" }],
  },
  {
    id: "kano-falcons", type: "Team", sport: "Football", name: "Kano Falcons", subline: "Academy team · Kano, Nigeria", initials: "KF", tags: ["Academy", "League member", "Since 2018"],
    stats: [{ label: "Players", value: 18 }, { label: "Matches", value: 26 }, { label: "Wins", value: 14 }],
    sections: [{ icon: "team", label: "Squad", meta: "18 registered players" }, { icon: "stats", label: "Season Statistics", meta: "14 wins · 6 draws" }, { icon: "history", label: "Fixtures and Results", meta: "Next match · Saturday" }, { icon: "verify", label: "Team Verification", meta: "Club approved" }],
  },
  {
    id: "rivergate-united", type: "Club", sport: "Football", name: "Rivergate United", subline: "Community club · Port Harcourt", initials: "RU", tags: ["Verified club", "4 squads", "Community"],
    stats: [{ label: "Squads", value: 4 }, { label: "Players", value: 68 }, { label: "Seasons", value: 12 }],
    sections: [{ icon: "team", label: "Teams and Squads", meta: "4 active squads" }, { icon: "stats", label: "Club Statistics", meta: "2025–26 season" }, { icon: "history", label: "Club History", meta: "Founded 2014" }, { icon: "verify", label: "Club Verification", meta: "Documents approved" }],
  },
  {
    id: "zainab-musa", type: "Player", sport: "Basketball", name: "Zainab Musa", subline: "Point guard · Abuja, Nigeria", initials: "ZM", tags: ["Featured", "Point guard", "National camp"],
    stats: [{ label: "Games", value: 31 }, { label: "Points", value: 14.6 }, { label: "Assists", value: 5.2 }],
    sections: [{ icon: "profile", label: "My Profile", meta: "Player identity" }, { icon: "stats", label: "Season Statistics", meta: "2025–26 season" }, { icon: "history", label: "Career History", meta: "2 teams · 5 seasons" }, { icon: "verify", label: "Verification", meta: "Identity checked" }],
  },
  {
    id: "bola-adeyemi", type: "Player", sport: "Athletics", name: "Bola Adeyemi", subline: "400 m · Lagos, Nigeria", initials: "BA", tags: ["National finalist", "400 m", "Personal best 51.8s"],
    stats: [{ label: "Races", value: 22 }, { label: "Best (s)", value: 51.8 }, { label: "Podiums", value: 8 }],
    sections: [{ icon: "profile", label: "Athlete Profile", meta: "Track and field details" }, { icon: "stats", label: "Race Statistics", meta: "Personal records" }, { icon: "history", label: "Competition History", meta: "22 recorded races" }, { icon: "verify", label: "Verification", meta: "Federation listed" }],
  },
  {
    id: "kaduna-spikers", type: "Team", sport: "Volleyball", name: "Kaduna Spikers", subline: "Women’s team · Kaduna, Nigeria", initials: "KS", tags: ["Premier division", "Women", "Since 2019"],
    stats: [{ label: "Players", value: 14 }, { label: "Matches", value: 20 }, { label: "Wins", value: 13 }],
    sections: [{ icon: "team", label: "Squad", meta: "14 active players" }, { icon: "stats", label: "Season Statistics", meta: "13 wins this season" }, { icon: "history", label: "Fixtures and Results", meta: "Next match · Friday" }, { icon: "verify", label: "Team Verification", meta: "Club approved" }],
  },
  {
    id: "lara-okafor", type: "Player", sport: "Tennis", name: "Lara Okafor", subline: "Singles · Enugu, Nigeria", initials: "LO", tags: ["U18", "Singles", "Regional champion"],
    stats: [{ label: "Matches", value: 28 }, { label: "Wins", value: 21 }, { label: "Titles", value: 4 }],
    sections: [{ icon: "profile", label: "Player Profile", meta: "Competition details" }, { icon: "stats", label: "Match Statistics", meta: "Singles · 2025–26" }, { icon: "history", label: "Tournament History", meta: "4 titles · 9 events" }, { icon: "verify", label: "Verification", meta: "Identity checked" }],
  },
  {
    id: "nigeria-youth-sport", type: "Organisation", sport: "Football", name: "Nigeria Youth Sport", subline: "Development network · Nigeria", initials: "NY", tags: ["Organisation", "Youth pathways", "National"],
    stats: [{ label: "Regions", value: 6 }, { label: "Partners", value: 24 }, { label: "Programs", value: 11 }],
    sections: [{ icon: "team", label: "Member Clubs", meta: "24 partner organisations" }, { icon: "stats", label: "Program Statistics", meta: "11 active programs" }, { icon: "history", label: "Network History", meta: "Growing since 2016" }, { icon: "verify", label: "Organisation Details", meta: "Verified network" }],
  },
];
