import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { IconArrowRight, IconCheck, IconX } from "@/components/icons";
import { BigWhistle, RaisedFlag } from "@/components/illustrations";
import { Button } from "@/components/ui/Button";
import { CoordinatorShell } from "@/components/ui/CoordinatorShell";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { PageHead } from "@/components/ui/Page";
import { PageState } from "@/components/ui/PageState";
import { KuidStrip } from "@/components/ui/Scoreboard";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { ApiError, getMe, getStageThreeCase, getStageThreeQueue, type StageThreeCase, type StageThreeQueueItem } from "@/lib/api";
import { sessionToken } from "@/lib/session";
import { StageSwitch } from "../StageSwitch";
import { decideStageThreeAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("review3"))("title") };
}
export const dynamic = "force-dynamic";

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined): string => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));

/**
 * Stage-three review: the identity document beside the athlete's details, the
 * assessment figures to record, then Approve or Reject. Plain form posts.
 */
export default async function StageThreeReviewPage({ searchParams }: { searchParams: Promise<Search> }) {
  const t = await getTranslations("review3");
  const tr = await getTranslations("review");
  const params = await searchParams;
  const token = await sessionToken();
  if (!token) redirect("/sign-in");

  let lga = one(params.lga);
  try {
    const me = await getMe(token);
    lga = lga || (me.roles.find((r) => r.scope_kind === "lga")?.scope_id ?? "");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/sign-in?ended=1");
    throw error;
  }
  if (!lga) return <PageState art={<RaisedFlag />} title={tr("noLga")}>{tr("noLgaText")}</PageState>;

  let queue: StageThreeQueueItem[];
  try {
    queue = await getStageThreeQueue(token, lga);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/sign-in?ended=1");
    if (error instanceof ApiError && error.status === 403) {
      return <PageState art={<RaisedFlag />} title={tr("noAccess")}>{tr("noAccessText")}</PageState>;
    }
    throw error;
  }

  const error = one(params.error);
  const done = one(params.done);
  const index = Math.max(Number.parseInt(one(params.n) || "0", 10) || 0, 0);
  const current = queue[index];
  let c: StageThreeCase | null = null;
  if (current) {
    try {
      c = await getStageThreeCase(token, lga, current.request_id);
    } catch (caught) {
      if (!(caught instanceof ApiError) || caught.status !== 404) throw caught;
    }
  }

  const banner = error ? (
    <Notice signal="red" title={tr("error")} className="mb-6"><p>{error}</p></Notice>
  ) : done ? (
    <Notice signal="done" title={done === "approved" ? t("approved") : tr("rejected")} className="mb-6"><p>{tr("told")}</p></Notice>
  ) : null;

  if (!current || !c) {
    return (
      <CoordinatorShell current="queue" lga={lga} token={token}>
        <StageSwitch lga={lga} current={3} />
        {banner}
        <PageState art={<BigWhistle />} title={queue.length ? tr("end") : tr("allCaught")}
          action={queue.length ? <Button href={`/review/stage-three?lga=${encodeURIComponent(lga)}`} size="lg" block>{tr("first")}</Button> : undefined}>
          {queue.length ? tr("endText") : t("emptyText")}
        </PageState>
      </CoordinatorShell>
    );
  }

  const next = `/review/stage-three?${new URLSearchParams({ lga, n: String(index + 1) })}`;
  const checklist = t.raw("checklist") as string[];

  return (
    <CoordinatorShell current="queue" lga={lga} token={token}>
      <StageSwitch lga={lga} current={3} />
      {banner}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHead eyebrow={t("eyebrow", { count: queue.length })} title={tr("title", { n: index + 1, total: queue.length })} className="mb-4" />
        <Button href={next} variant="ghost" iconAfter={<IconArrowRight size={20} aria-hidden="true" />}>{tr("skip")}</Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <figure className="overflow-hidden rounded-card border border-line bg-surface">
          <figcaption className="px-3 py-2 text-xs font-bold uppercase tracking-[0.1em] text-muted">{t("document")}</figcaption>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/review-media/stage-three/${encodeURIComponent(lga)}/${encodeURIComponent(c.request_id)}`} alt={t("documentAlt")}
            className="aspect-[4/3] w-full bg-surface-2 object-contain" width={640} height={480} />
        </figure>

        <div className="space-y-5">
          <section aria-labelledby="check" className="rounded-card border-2 border-line-strong p-4">
            <h2 id="check" className="text-lg uppercase">{tr("check")}</h2>
            <dl className="mt-3 space-y-3">
              <div><dt className="text-xs font-bold uppercase tracking-[0.1em] text-muted">{tr("name")}</dt><dd className="font-display text-2xl font-extrabold uppercase italic">{c.full_name}</dd></div>
              <div><dt className="text-xs font-bold uppercase tracking-[0.1em] text-muted">{tr("dob")}</dt><dd className="font-bold">{tr("age", { age: c.age })}</dd></div>
            </dl>
            <KuidStrip kuid={c.kuid} label={tr("id")} className="mt-4" />
          </section>

          <form action={decideStageThreeAction} className="space-y-4">
            <input type="hidden" name="lga" value={lga} />
            <input type="hidden" name="id" value={c.request_id} />
            <fieldset className="space-y-3">
              <legend className="text-lg uppercase">{t("assessment")}</legend>
              <p className="text-xs text-muted">{t("assessmentHint")}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {c.measures.map((m) => (
                  <Field key={m.key} name={`m_${m.key}`} label={`${m.label} (${m.unit})`} hint={`${m.low}–${m.high}`}>
                    {(a) => <Input {...a} inputMode="decimal" />}
                  </Field>
                ))}
              </div>
            </fieldset>
            <Checkbox name="checked" value="yes" required>
              <span className="block font-bold">{checklist.join(" · ")}</span>
            </Checkbox>
            <SubmitButton name="decision" value="approve" pendingLabel={tr("approving")} icon={<IconCheck size={22} stroke={3} aria-hidden="true" />}>
              {t("approve")}
            </SubmitButton>
          </form>

          <form action={decideStageThreeAction} className="space-y-3 rounded-card bg-danger-bg p-4">
            <input type="hidden" name="lga" value={lga} />
            <input type="hidden" name="id" value={c.request_id} />
            <Field name="reason" label={tr("rejectLabel")} hint={tr("rejectHint")}>
              {(a) => <Textarea {...a} maxLength={1000} required />}
            </Field>
            <SubmitButton name="decision" value="reject" variant="danger" pendingLabel={tr("rejecting")} icon={<IconX size={22} stroke={3} aria-hidden="true" />}>
              {tr("reject")}
            </SubmitButton>
          </form>
        </div>
      </div>
    </CoordinatorShell>
  );
}
