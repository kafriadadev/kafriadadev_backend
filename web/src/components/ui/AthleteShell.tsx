import { getTranslations } from "next-intl/server";

import { IconHome, IconMessages, IconShoppingBag, IconTrophy } from "@/components/icons";
import { TabBar } from "./Navigation";

/**
 * Where a screen sits. Four tabs; the card, verification and details screens live
 * under Home (the hub at /me links each), and the club screens under Community.
 */
export type AthleteTab = "home" | "card" | "verify" | "me" | "leagues" | "community" | "clubs" | "shop";

const TAB_OF: Record<AthleteTab, "home" | "leagues" | "community" | "shop"> = {
  home: "home", card: "home", verify: "home", me: "home",
  leagues: "leagues", community: "community", clubs: "community", shop: "shop",
};

/**
 * The athlete's screens: their own tab bar (bottom on phones, a rail on wide
 * screens) beside the content. Accounts with no athlete record get the
 * content alone.
 */
export async function AthleteShell({ current, kuid, children }: { current: AthleteTab; kuid: string | null; children: React.ReactNode }) {
  if (!kuid) return <div data-signed-in="" className="mx-auto w-full max-w-measure px-4 pb-16 pt-8 sm:px-6">{children}</div>;
  const t = await getTranslations("athleteNav");
  const icon = (I: typeof IconHome) => <I size={22} aria-hidden="true" />;
  const items = [
    { key: "home", href: "/me", label: t("home"), icon: icon(IconHome) },
    { key: "leagues", href: "/leagues", label: t("leagues"), icon: icon(IconTrophy) },
    { key: "community", href: "/community", label: t("community"), icon: icon(IconMessages) },
    { key: "shop", href: "/shop", label: t("shop"), icon: icon(IconShoppingBag) },
  ];
  const currentHref = items.find((i) => i.key === TAB_OF[current])?.href ?? "/me";
  return (
    <div data-signed-in="" className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6 md:flex md:gap-10">
      <div className="min-w-0 flex-1 pb-16 md:max-w-measure">{children}</div>
      {/* After the content in the page, so the phone spacer sits at the bottom;
          first on wide screens, as the rail. */}
      <div className="md:sticky md:top-24 md:order-first md:self-start">
        <TabBar label={t("label")} current={currentHref} items={items} />
      </div>
    </div>
  );
}
