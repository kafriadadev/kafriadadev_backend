import { AdminShell } from "@/components/AdminNav";
import { AthleteShell } from "@/components/ui/AthleteShell";
import { ClubShell } from "@/components/ui/ClubShell";
import type { Me } from "@/lib/api";

/**
 * A screen shared by every role (Leagues, Shop) in the frame of whoever is looking:
 * a club's tabs when opened from a club they run, an athlete's tabs, or the
 * administrator console.
 */
export function RoleFrame({
  me, club, tab, adminHref, children,
}: {
  me: Me;
  club: string;
  tab: "leagues" | "shop";
  adminHref: string;
  children: React.ReactNode;
}) {
  const runs = me.roles.some((r) => r.role === "club_admin" && r.scope_kind === "club" && r.scope_id === club);
  if (club && runs) return <ClubShell current={tab} clubId={club}>{children}</ClubShell>;
  if (me.kuid) return <AthleteShell current={tab} kuid={me.kuid}>{children}</AthleteShell>;
  if (me.roles.some((r) => r.role === "super_admin")) return <AdminShell current={adminHref}><div className="mx-auto max-w-measure p-6">{children}</div></AdminShell>;
  const own = me.roles.find((r) => r.role === "club_admin" && r.scope_kind === "club" && r.scope_id);
  if (own?.scope_id) return <ClubShell current={tab} clubId={own.scope_id}>{children}</ClubShell>;
  return <div data-signed-in="" className="mx-auto w-full max-w-measure px-4 pb-16 pt-8 sm:px-6">{children}</div>;
}
