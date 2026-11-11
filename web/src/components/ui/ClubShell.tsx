import { getTranslations } from "next-intl/server";

import { IconHome, IconShoppingBag, IconTrophy, IconUsersGroup } from "@/components/icons";
import { TabBar } from "./Navigation";

export type ClubTab = "home" | "squad" | "leagues" | "shop";

/**
 * A club's screens: Home (the dashboard), Squad (players and invitations), Leagues
 * and Shop. Bottom on phones, a rail on wide screens, like the athlete's.
 */
export async function ClubShell({ current, clubId, children }: { current: ClubTab; clubId: string; children: React.ReactNode }) {
  const t = await getTranslations("clubNav");
  const base = `/clubs/${encodeURIComponent(clubId)}`;
  const q = `?club=${encodeURIComponent(clubId)}`;
  const icon = (I: typeof IconHome) => <I size={22} aria-hidden="true" />;
  const items = [
    { key: "home", href: base, label: t("home"), icon: icon(IconHome) },
    { key: "squad", href: `${base}?tab=invitations`, label: t("squad"), icon: icon(IconUsersGroup) },
    { key: "leagues", href: `/leagues${q}`, label: t("leagues"), icon: icon(IconTrophy) },
    { key: "shop", href: `/shop${q}`, label: t("shop"), icon: icon(IconShoppingBag) },
  ];
  const currentHref = items.find((i) => i.key === current)?.href ?? base;
  return (
    <div data-signed-in="" className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6 md:flex md:gap-10">
      <div className="min-w-0 flex-1 pb-16 md:max-w-measure">{children}</div>
      <div className="md:sticky md:top-24 md:order-first md:self-start">
        <TabBar label={t("label")} current={currentHref} items={items} />
      </div>
    </div>
  );
}
