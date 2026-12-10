import { notFound, redirect } from "next/navigation";
import { CoreWorkspace } from "@/components/core/CoreWorkspace";
import { loadCore } from "@/components/core/coreAccount";

export const dynamic = "force-dynamic";

export default async function CoreModulePage({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ module }, query] = await Promise.all([params, searchParams]);
  const { role, data } = await loadCore(typeof query.role === "string" ? query.role : undefined);
  if (!data.roleModules[role].some((item) => item.key === module)) notFound();
  // A signed-in club manages its squad and officials on the club dashboard itself.
  const club = role === "club" ? data.live?.club : undefined;
  if (club && (module === "athletes" || module === "officials")) {
    redirect(`/clubs/${encodeURIComponent(club.club_id)}?tab=${module === "athletes" ? "roster" : "officials"}`);
  }
  return <CoreWorkspace tab="club" role={role} module={module} data={data} />;
}
