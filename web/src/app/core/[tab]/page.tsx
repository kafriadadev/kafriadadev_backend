import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CoreWorkspace } from "@/components/core/CoreWorkspace";
import { loadCore } from "@/components/core/coreAccount";
import type { CoreTab } from "@/components/core/coreData";

const TABS: readonly string[] = ["home", "club", "profile", "community", "marketplace"];

export const metadata: Metadata = { title: "KAFRIADA CORE" };
export const dynamic = "force-dynamic";

export default async function CoreTabPage({
  params,
  searchParams,
}: {
  params: Promise<{ tab: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ tab }, query] = await Promise.all([params, searchParams]);
  if (!TABS.includes(tab)) notFound();
  const { role, data } = await loadCore(typeof query.role === "string" ? query.role : undefined);
  return <CoreWorkspace tab={tab as CoreTab} role={role} data={data} />;
}
