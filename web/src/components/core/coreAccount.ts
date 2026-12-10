import "server-only";

import { redirect } from "next/navigation";

import {
  ApiError, getClub, getMe, getMyClubs, getProfile,
  type Me,
} from "@/lib/api";
import { sessionToken } from "@/lib/session";
import { CORE_PREVIEW_DATA, withCoreApiRecords, type CoreDataSource, type CoreLive } from "./coreData";
import type { CoreRole } from "./coreFixtures";

type Person = CoreDataSource["rolePeople"][CoreRole];

const STAGE_CREDENTIAL: Record<1 | 2 | 3, string> = {
  1: "Registered athlete",
  2: "Under verification",
  3: "Verified athlete",
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "K";
}

/** Coordinators and super administrators run the governing side; nothing else does yet. */
function organizationOf(me: Me): CoreLive["organization"] {
  if (me.roles.some((r) => r.role === "super_admin")) {
    return { title: "KAFRIADA NET administration", scope: "All LGAs", href: "/admin" };
  }
  const lga = me.roles.find((r) => r.role === "lga_coordinator");
  if (lga) return { title: "LGA coordinator", scope: lga.scope_name ?? "Your LGA", href: "/coordinator" };
  return undefined;
}

/**
 * Loads the workspace for whoever is signed in. Only the roles the account holds are
 * offered; a role asked for in the address that the account does not hold is ignored.
 */
export async function loadCore(requested: string | undefined): Promise<{ role: CoreRole; data: CoreDataSource }> {
  const token = await sessionToken();
  if (!token) redirect("/sign-in");

  let me: Me;
  try {
    me = await getMe(token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/sign-in?ended=1");
    throw error;
  }

  const live: CoreLive = {};
  const people: Partial<Record<CoreRole, Person>> = {};
  const roles: CoreRole[] = [];

  if (me.kuid) {
    const [profile, clubs] = await Promise.all([getProfile(me.kuid), getMyClubs(token)]);
    live.athlete = { profile, club: clubs.current, invitations: clubs.invitations.length };
    people.athlete = {
      name: profile.full_name,
      initials: initials(profile.full_name),
      id: profile.kuid,
      location: [profile.lga_name, profile.state_name].filter(Boolean).join(", "),
      credential: STAGE_CREDENTIAL[profile.stage],
    };
    roles.push("athlete");
  }

  const clubGrant = me.roles.find((r) => r.role === "club_admin" && r.scope_kind === "club" && r.scope_id);
  if (clubGrant?.scope_id) {
    const club = await getClub(token, clubGrant.scope_id);
    live.club = club;
    people.club = {
      name: club.name,
      initials: initials(club.name),
      id: `Stage ${club.stage} club`,
      location: club.lga_name,
      credential: club.verified ? "Verified club" : club.status === "approved" ? "Approved club" : "Awaiting approval",
    };
    roles.push("club");
  }

  const organization = organizationOf(me);
  if (organization) {
    live.organization = organization;
    people.organization = {
      name: me.full_name,
      initials: initials(me.full_name),
      id: organization.title,
      location: organization.scope,
      credential: organization.title,
    };
    roles.push("organization");
  }

  // An account with none of these (a staff member with no grant yet) still gets a home.
  if (roles.length === 0) {
    people.fan = { name: me.full_name, initials: initials(me.full_name), id: "KAFRIADA NET account", location: me.lga_name ?? "", credential: "Member" };
    roles.push("fan");
  }

  const role = roles.includes(requested as CoreRole) ? (requested as CoreRole) : roles[0];
  const data = withCoreApiRecords({
    roles: roles as unknown as CoreDataSource["roles"],
    rolePeople: { ...CORE_PREVIEW_DATA.rolePeople, ...people },
  });
  return { role, data: { ...data, live } };
}
