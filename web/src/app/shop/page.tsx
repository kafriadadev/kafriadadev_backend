import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { RoleFrame } from "@/components/RoleFrame";
import { IconShieldCheck, IconShirtSport, IconShoppingBag } from "@/components/icons";
import { PageHead } from "@/components/ui/Page";
import { ApiError, getMe, type Me } from "@/lib/api";
import { sessionToken } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("shop"))("title") };
}
export const dynamic = "force-dynamic";

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined): string => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));

/** The marketplace: not open yet. Says what is coming and nothing more. */
export default async function ShopPage({ searchParams }: { searchParams: Promise<Search> }) {
  const t = await getTranslations("shop");
  const params = await searchParams;
  const token = await sessionToken();
  if (!token) redirect("/sign-in");
  let me: Me;
  try {
    me = await getMe(token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/sign-in?ended=1");
    throw error;
  }
  const coming = [
    { icon: IconShirtSport, text: t("kit") },
    { icon: IconShoppingBag, text: t("deals") },
    { icon: IconShieldCheck, text: t("sellers") },
  ];
  return (
    <RoleFrame me={me} club={one(params.club)} tab="shop" adminHref="/admin/marketplace">
      <PageHead eyebrow={t("eyebrow")} title={t("title")} lede={t("lede")} />
      <ul className="space-y-3">
        {coming.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-3 rounded-card border border-line bg-surface p-4">
            <Icon size={24} className="mt-0.5 shrink-0 text-link" aria-hidden="true" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </RoleFrame>
  );
}
