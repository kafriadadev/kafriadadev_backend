import { CoreWorkspace } from "@/components/core/CoreWorkspace";
import { loadCore } from "@/components/core/coreAccount";

export const dynamic = "force-dynamic";

export default async function CoreClubWorkspace({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const { role, data } = await loadCore(typeof query.role === "string" ? query.role : undefined);
  return <CoreWorkspace tab="club" role={role} data={data} />;
}
