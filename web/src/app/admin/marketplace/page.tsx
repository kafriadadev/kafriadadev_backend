import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/AdminNav";
import { ApiError, getMe } from "@/lib/api";
import { sessionToken } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("adminMarketplace"))("title") };
}
export const dynamic = "force-dynamic";

/** The administrator's marketplace section: not open yet. */
export default async function AdminMarketplacePage() {
  const t = await getTranslations("adminMarketplace");
  const token = await sessionToken();
  if (!token) redirect("/sign-in");
  try {
    const me = await getMe(token);
    if (!me.roles.some((r) => r.role === "super_admin")) redirect("/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/sign-in?ended=1");
    throw error;
  }
  const items = t.raw("items") as string[];
  return (
    <AdminShell current="/admin/marketplace">
      <div className="mx-auto max-w-measure p-6">
        <h1 className="text-2xl uppercase">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("lede")}</p>
        <ul className="mt-6 list-disc space-y-2 pl-5">
          {items.map((i) => <li key={i}>{i}</li>)}
        </ul>
      </div>
    </AdminShell>
  );
}
