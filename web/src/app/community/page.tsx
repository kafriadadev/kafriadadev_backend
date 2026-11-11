import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { IconArrowRight, IconShieldCheck, IconShirtSport } from "@/components/icons";
import { AthleteShell } from "@/components/ui/AthleteShell";
import { Button } from "@/components/ui/Button";
import { PageHead } from "@/components/ui/Page";
import { Pill, type Tone } from "@/components/ui/Pill";
import { ApiError, getMe, getMyClubs, getStageThree, getVerification, type Me, type MyClubs, type StageThree, type Verification } from "@/lib/api";
import { sessionToken } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("community"))("title") };
}
export const dynamic = "force-dynamic";

const TONE: Record<string, Tone> = {
  approved: "good", under_review: "check", rejected: "bad", escalated: "bad", draft: "neutral", none: "neutral", revoked: "bad",
};

/**
 * Community: what is happening around the athlete. Club invitations waiting for an
 * answer, and where each verification stage stands, each with the screen to act on it.
 */
export default async function CommunityPage() {
  const t = await getTranslations("community");
  const token = await sessionToken();
  if (!token) redirect("/sign-in");

  let me: Me;
  let clubs: MyClubs;
  let two: Verification;
  let three: StageThree;
  try {
    [me, clubs, two, three] = await Promise.all([getMe(token), getMyClubs(token), getVerification(token), getStageThree(token)]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/sign-in?ended=1");
    if (error instanceof ApiError && error.status === 404) redirect("/me");
    throw error;
  }

  const stages = [
    { n: 2, state: two.state, href: "/verify" },
    { n: 3, state: three.eligible ? three.state : "locked", href: "/verify/stage-three" },
  ];

  return (
    <AthleteShell current="community" kuid={me.kuid}>
      <PageHead eyebrow={t("eyebrow")} title={t("title")} />

      <section aria-labelledby="invitations">
        <h2 id="invitations" className="flex items-center gap-2 text-lg uppercase">
          <IconShirtSport size={22} aria-hidden="true" />{t("invitations")}
        </h2>
        {clubs.invitations.length ? (
          <ul className="mt-3 space-y-2">
            {clubs.invitations.map((i) => (
              <li key={i.roster_id} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4">
                <span className="font-bold">{i.club_name}</span>
                <Button href="/clubs" size="sm" iconAfter={<IconArrowRight size={18} aria-hidden="true" />}>{t("answer")}</Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-card bg-surface p-4 text-muted">
            {clubs.current ? t("inClub", { club: clubs.current.club_name }) : t("noInvitations")}
          </p>
        )}
      </section>

      <section aria-labelledby="verification" className="mt-10">
        <h2 id="verification" className="flex items-center gap-2 text-lg uppercase">
          <IconShieldCheck size={22} aria-hidden="true" />{t("verification")}
        </h2>
        <ul className="mt-3 space-y-2">
          {stages.map((s) => (
            <li key={s.n}>
              <a href={s.href} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 font-bold no-underline">
                <span>{t("stage", { n: s.n })}</span>
                <Pill tone={TONE[s.state] ?? "neutral"}>{t(`state.${s.state}`)}</Pill>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </AthleteShell>
  );
}
