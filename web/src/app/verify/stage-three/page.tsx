import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { IconArrowRight, IconCheck, IconIdBadge2, IconShieldCheck } from "@/components/icons";
import { AthleteShell } from "@/components/ui/AthleteShell";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHead } from "@/components/ui/Page";
import { Pill, type Tone } from "@/components/ui/Pill";
import { Stepper } from "@/components/ui/Stepper";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { ApiError, getMe, getStageThree, type FileStatus, type Me, type StageThree } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatNaira } from "@/lib/money";
import { sessionToken } from "@/lib/session";
import { resubmitAction, uploadDocumentAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("stage3"))("title") };
}
export const dynamic = "force-dynamic";

type Search = Record<string, string | string[] | undefined>;
type T = Awaited<ReturnType<typeof getTranslations<"stage3">>>;
type TV = Awaited<ReturnType<typeof getTranslations<"verify">>>;
const one = (v: string | string[] | undefined): string => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));

/**
 * Stage three: the identity document, the payment, then an officer's check and the
 * StatVest assessment. It reads the API's record and shows the matching screen; the
 * state moves only when a payment settles or a reviewer decides.
 */
export default async function StageThreePage({ searchParams }: { searchParams: Promise<Search> }) {
  const t = await getTranslations("stage3");
  const tv = await getTranslations("verify");
  const params = await searchParams;
  const token = await sessionToken();
  if (!token) redirect("/sign-in");

  let me: Me;
  let s: StageThree;
  try {
    [me, s] = await Promise.all([getMe(token), getStageThree(token)]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect("/sign-in?ended=1");
    if (error instanceof ApiError && error.status === 404) {
      return (
        <AthleteShell current="verify" kuid={null}>
          <PageHead title={t("title")} />
          <Notice signal="flag" title={tv("notAthlete")}><p>{tv("notAthleteText")}</p></Notice>
        </AthleteShell>
      );
    }
    throw error;
  }

  const error = one(params.error);
  const saved = one(params.saved);
  const step = s.state === "under_review" || s.state === "approved" ? 2 : s.ready_to_pay ? 1 : 0;
  const steps = t.raw("steps") as string[];

  return (
    <AthleteShell current="verify" kuid={me.kuid}>
      <div className="mb-6">
        <Stepper steps={steps} current={step} label={t("eyebrow")} progressText={`${t("eyebrow")} · ${steps[step]}`} />
      </div>
      {error ? (
        <Notice signal="red" title={t("error")} className="mb-6"><p>{error}</p></Notice>
      ) : saved ? (
        <Notice signal="done" title={t("saved")} className="mb-6"><p>{t("savedText")}</p></Notice>
      ) : null}

      {!s.eligible ? (
        <>
          <PageHead eyebrow={t("eyebrow")} title={t("title")} />
          <Notice signal="flag" title={t("notYet")}
            action={<Button href="/verify" iconAfter={<IconArrowRight size={20} aria-hidden="true" />}>{t("toStageTwo")}</Button>}>
            <p>{t("notYetText")}</p>
          </Notice>
        </>
      ) : s.state === "under_review" ? (
        <>
          <PageHead eyebrow={t("eyebrow")} title={t("reviewTitle")} />
          <Notice signal="var" title={t("reviewLead")}><p>{t("reviewText")}</p></Notice>
        </>
      ) : s.state === "approved" ? (
        <>
          <PageHead eyebrow={t("eyebrow")} title={t("approvedTitle")} />
          <Notice signal="done" title={t("approvedLead")}
            action={me.kuid ? <Button href={`/a/${encodeURIComponent(me.kuid)}`} iconAfter={<IconArrowRight size={20} aria-hidden="true" />}>{t("seeProfile")}</Button> : undefined} />
        </>
      ) : s.state === "rejected" ? (
        <>
          <PageHead eyebrow={t("eyebrow")} title={t("rejectedTitle")} />
          <Notice signal="yellow" title={t("reason")}>
            <blockquote className="border-l-4 border-boot pl-3 text-md">{s.reason}</blockquote>
            <p><strong>{t("noSecondFee")}</strong></p>
          </Notice>
          <h2 className="mt-8 text-lg uppercase">{t("replace")}</h2>
          <div className="mt-3"><DocumentForm t={t} tv={tv} status={s.document} /></div>
          <form action={resubmitAction} className="mt-6 space-y-2">
            <SubmitButton disabled={s.document !== "ready"} pendingLabel={t("resubmitting")}>{t("resubmit")}</SubmitButton>
            {s.document !== "ready" ? <p className="text-xs text-muted">{t("resubmitNeed")}</p> : null}
          </form>
        </>
      ) : (
        <Start t={t} tv={tv} s={s} />
      )}
    </AthleteShell>
  );
}

const FILE_TONE: Record<string, Tone> = { ready: "good", uploaded: "check", pending: "check", unreadable: "bad" };

function DocumentForm({ t, tv, status }: { t: T; tv: TV; status: FileStatus }) {
  const key = status && ["ready", "uploaded", "pending", "unreadable"].includes(status) ? status : "none";
  return (
    <form id="upload" action={uploadDocumentAction} encType="multipart/form-data" className="scroll-mt-24 space-y-4">
      <div className={cn("rounded-card border-2 border-dashed p-4", status === "ready" ? "border-pitch" : "border-line-strong")}>
        <div className="flex items-start justify-between gap-3">
          <label htmlFor="document" className="flex items-center gap-2 font-bold"><IconIdBadge2 size={20} aria-hidden="true" />{t("document")}</label>
          <Pill tone={FILE_TONE[key] ?? "neutral"} icon={key === "ready" ? <IconCheck size={16} aria-hidden="true" /> : undefined}>
            {tv(`file.${key}`)}
          </Pill>
        </div>
        <p className="mt-1 text-xs text-muted">{t("documentHint")}</p>
        <input id="document" name="document" type="file" accept="image/jpeg,image/png,image/webp"
          className="mt-3 block w-full text-xs file:mr-3 file:min-h-12 file:cursor-pointer file:rounded-pill file:border-0 file:bg-surface-2 file:px-4 file:font-bold file:text-text" />
      </div>
      <SubmitButton variant="secondary" pendingLabel={t("uploading")}>{t("upload")}</SubmitButton>
      <p className="text-xs text-muted">{t("uploadNote")}</p>
    </form>
  );
}

function Start({ t, tv, s }: { t: T; tv: TV; s: StageThree }) {
  const gets = t.raw("gets") as string[];
  const processing = s.document === "uploaded" || s.document === "pending";
  return (
    <>
      <PageHead eyebrow={t("eyebrow")} title={t("title")} />
      <section aria-labelledby="pitch" className="rounded-card bg-surface p-5">
        <h2 id="pitch" className="flex items-center gap-2 text-xl uppercase">
          <IconShieldCheck size={24} className="text-verified" aria-hidden="true" />{t("pitch")}
        </h2>
        <ul className="mt-4 space-y-2">
          {gets.map((g) => (
            <li key={g} className="flex items-start gap-2"><IconCheck size={20} className="mt-0.5 shrink-0 text-link" aria-hidden="true" />{g}</li>
          ))}
        </ul>
        <p className="mt-5">
          <span className="block whitespace-nowrap font-display text-4xl font-extrabold italic scoreboard-digits">{formatNaira(s.price_kobo)}</span>
          <span className="text-muted">{t("price")}</span>
        </p>
        <p className="mt-4 text-sm text-muted">{t("assessment")}</p>
      </section>

      <h2 className="mt-10 text-lg uppercase">{t("documentTitle")}</h2>
      <div className="mt-3"><DocumentForm t={t} tv={tv} status={s.document} /></div>
      {processing ? (
        <p className="mt-4 text-muted">{t("processing")} <a href="/verify/stage-three">{t("checkAgain")}</a></p>
      ) : null}
      <div className="mt-6">
        {s.ready_to_pay ? (
          <Button href="/pay?purpose=stage3_athlete" size="lg" block iconAfter={<IconArrowRight size={20} aria-hidden="true" />}>{t("continue")}</Button>
        ) : (
          <p className="rounded-card bg-surface p-4 text-center text-muted">{t("needDocument")}</p>
        )}
      </div>
    </>
  );
}
