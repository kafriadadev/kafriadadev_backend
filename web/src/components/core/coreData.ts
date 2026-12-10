import {
  CORE_ATHLETES,
  CORE_CLUBS,
  CORE_HOME_FEATURES,
  CORE_LISTINGS,
  CORE_MATCHES,
  CORE_MORE_LINKS,
  CORE_POSTS,
  CORE_ROLES,
  ROLE_LABELS,
  ROLE_MODULES,
  ROLE_PEOPLE,
  type CoreRole,
} from "./coreFixtures";
import type { ClubDashboard, Membership, PublicProfile } from "@/lib/api";

/** The signed-in person's own records, shown in place of sample data wherever they exist. */
export type CoreLive = {
  athlete?: { profile: PublicProfile; club: Membership | null; invitations: number };
  club?: ClubDashboard;
  organization?: { title: string; scope: string; href: string };
};

export type { CoreRole, CoreTab, CoreModule } from "./coreFixtures";

/** View models consumed by CORE screens. They intentionally hide API wire shapes. */
export type CoreAthlete = (typeof CORE_ATHLETES)[number];
export type CoreClub = (typeof CORE_CLUBS)[number];
export type CoreMatch = (typeof CORE_MATCHES)[number];
export type CorePost = (typeof CORE_POSTS)[number];
export type CoreListing = (typeof CORE_LISTINGS)[number];

/**
 * Screen data contract. A future API adapter can map the backend's existing
 * response types into these view models without changing the UI components.
 */
export type CoreDataSource = {
  roles: typeof CORE_ROLES;
  roleLabels: typeof ROLE_LABELS;
  roleModules: typeof ROLE_MODULES;
  rolePeople: typeof ROLE_PEOPLE;
  homeFeatures: typeof CORE_HOME_FEATURES;
  athletes: CoreAthlete[];
  clubs: CoreClub[];
  matches: CoreMatch[];
  posts: CorePost[];
  listings: CoreListing[];
  moreLinks: typeof CORE_MORE_LINKS;
  source: "preview" | "mixed" | "api";
  /** Present when the workspace is loaded for a signed-in account. */
  live?: CoreLive;
};

/** Preview source for platform features without a backend endpoint yet. */
export const CORE_PREVIEW_DATA: CoreDataSource = {
  roles: CORE_ROLES,
  roleLabels: ROLE_LABELS,
  roleModules: ROLE_MODULES,
  rolePeople: ROLE_PEOPLE,
  homeFeatures: CORE_HOME_FEATURES,
  athletes: CORE_ATHLETES,
  clubs: CORE_CLUBS,
  matches: CORE_MATCHES,
  posts: CORE_POSTS,
  listings: CORE_LISTINGS,
  moreLinks: CORE_MORE_LINKS,
  source: "preview",
};

export function modulesForRole(data: CoreDataSource, role: CoreRole) {
  return data.roleModules[role];
}

/** Compose API-mapped records over examples while endpoints are delivered in stages. */
export function withCoreApiRecords(
  records: Partial<Omit<CoreDataSource, "source">>,
  source: "mixed" | "api" = "mixed",
): CoreDataSource {
  return { ...CORE_PREVIEW_DATA, ...records, source };
}

/** Map the established public athlete endpoint to the CORE discovery card shape. */
export function mapApiAthlete(profile: PublicProfile): CoreAthlete {
  return {
    name: profile.full_name,
    role: profile.playing_position ?? "Athlete",
    location: [profile.lga_name, profile.state_name].filter(Boolean).join(", "),
    sport: profile.sport,
    stats: "Open official profile for verified performance",
    verified: profile.is_verified,
    followers: 0,
    engagement: 0,
  };
}

/** Map the existing club detail and athlete membership responses to club cards. */
export function mapApiClub(club: ClubDashboard): CoreClub {
  return {
    name: club.name,
    location: club.lga_name,
    sport: club.sport,
    members: `${club.players} athletes`,
    verified: club.verified,
  };
}

export function mapApiMembership(membership: Membership): CoreClub {
  return {
    name: membership.club_name,
    location: membership.lga_name,
    sport: membership.sport,
    members: "Member",
    verified: membership.verified_club,
  };
}
