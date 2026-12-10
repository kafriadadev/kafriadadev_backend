import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";

import { IconPosition, IconShieldCheck, IconShirtSport, IconUserPlus } from "@/components/icons";
import { KitRail, RaisedFlag } from "@/components/illustrations";
import { Iso } from "@/components/iso/Iso";
import { squadBench } from "@/components/iso/scenes";
import { ClubShell } from "@/components/ui/ClubShell";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHead } from "@/components/ui/Page";
import { EmptyState, PageState } from "@/components/ui/PageState";
import { Pill } from "@/components/ui/Pill";
import { Scoreboard } from "@/components/ui/Scoreboard";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Tabs } from "@/components/ui/Tabs";
import { ApiError, getClub, getMe, getClubVerification, type ClubDashboard, type ClubOfficial, type ClubRosterRow } from "@/lib/api";
import { Field, Input, Select } from "@/components/ui/Field";
import { AGE_GROUPS, CATEGORIES, CLUB_LEVELS, CLUB_TYPES } from "@/lib/clubProfile";
import { formatNaira } from "@/lib/money";
import { positionUnit } from "@/lib/positions";
import { sessionToken } from "@/lib/session";
import { addOfficialAction, jerseyAction, removeAction, removeOfficialAction } from "./actions";
import { CountUp } from "@/components/ui/CountUp";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("club"))("tabs.roster") };
}
export const dynamic = "force-dynamic";

type Search = Record<string, string | string[] | undefined>;
type T = Awaited<ReturnType<typeof getTranslations<"club">>>;
const one = (v: string | string[] | undefined): string => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));
const TABS = ["roster", "invitations", "officials", "details"] as const;
const OFFICIAL_ROLES = ["chairman", "secretary", "team_manager", "head_coach", "assistant_coach", "technical_director", "other"] as const;

/**
 * A club's dashboard (CLB-02): the numbers, the squad, invitations, the
 * record. Which club a person may open is the API's decision from their own
 * grants; this screen shows what the API returns for the id in the address.
 */
export default async function ClubPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const t = await getTranslations("club");
  const { id } = await params;
  const query = await searchParams;
  const token = await sessionToken();
  if (!token) redirect("/sign-in");

  let club: ClubDashboard;
  let kuid: string | null = null;
  try {
    [club, kuid] = await Promise.all([getClub(token, id), getMe(token).then((m) => m.kuid)]);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/sign-in?ended=1");
      if (error.status === 403 || error.status === 404) {
        return (
          <PageState art={<RaisedFlag />} title={t("noAccessTitle")} action={<Button href="/me" size="lg" block>{t("back")}</Button>}>
            {t("noAccess")}
          </PageState>
        );
      }
    }
    throw error;
  }
  const price = club.verified ? null : await getClubVerification(token, id).then((v) => v.price_kobo).catch(() => null);

  const tab = TABS.find((k) => k === one(query.tab)) ?? "roster";
  const base = `/clubs/${encodeURIComponent(club.club_id)}`;
  const players = club.roster.filter((r) => r.state !== "invited");
  const invited = club.roster.filter((r) => r.state === "invited");
  const approved = club.status === "approved";
  const flash = (key: string, signal: "done" | "red", title: string, text: string) =>
    one(query[key]) ? <Notice signal={signal} title={title}><p>{key === "error" ? one(query.error) : text}</p></Notice> : null;

  return (
    <ClubShell current={tab === "roster" ? "home" : "squad"} clubId={id}>
      <PageHead back={{ href: "/me", label: t("back") }} eyebrow={t("eyebrow", { sport: club.sport, lga: club.lga_name })} title={club.name} />

      <div className="mb-6 space-y-3 empty:hidden">
        {flash("registered", "done", t("registered"), t("registeredText"))}
        {flash("invited", "done", t("invited"), t("invitedText"))}
        {flash("saved", "done", t("saved"), t("savedText"))}
        {flash("removed", "done", t("removed"), t("removedText"))}
        {flash("numbered", "done", t("jerseySaved"), t("jerseySavedText"))}
        {flash("official_added", "done", t("officials.added"), t("officials.addedText"))}
        {flash("official_removed", "done", t("officials.removedTitle"), t("officials.removedText"))}
        {flash("error", "red", t("error"), "")}
        {club.status === "pending_review" || club.status === "unconfirmed" ? (
          <Notice signal="var" title={t("pending")}><p>{t("pendingText")}</p></Notice>
        ) : club.status === "suspended" ? (
          <Notice signal="flag" title={t("suspended")}><p>{t("suspendedText")}</p></Notice>
        ) : null}
      </div>

      <Scoreboard
        items={[
          { label: t("stats.players"), value: <CountUp value={club.players} /> },
          { label: t("stats.verified"), value: <CountUp value={club.verified_players} />, accent: true },
          { label: t("stats.invites"), value: <CountUp value={club.invites_out} /> },
        ]}
      />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line p-4">
        {club.verified ? (
          <>
            <div>
              <Pill tone="good" icon={<IconShieldCheck size={16} aria-hidden="true" />}>{t("stage", { stage: club.stage })}</Pill>
              <p className="mt-1 text-xs text-muted">{t("limit", { limit: club.player_limit })}</p>
            </div>
            {club.stage === 2 ? <Button href={`${base}/stage-three`} variant="secondary">{t("toStage3")}</Button> : null}
          </>
        ) : (
          <>
            <div>
              <p className="font-bold">{t("notVerified")}</p>
              {price ? <p className="text-xs text-muted">{t("notVerifiedText", { price: formatNaira(price) })}</p> : null}
            </div>
            {approved ? <Button href={`${base}/verify`} variant="secondary" icon={<IconShieldCheck size={20} aria-hidden="true" />}>{t("verify")}</Button> : null}
          </>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
        <Tabs
          className="flex-1"
          label={t("tabsLabel")}
          current={`${base}?tab=${tab}`}
          items={TABS.map((k) => ({
            href: `${base}?tab=${k}`,
            label: t(`tabs.${k}`),
            count: k === "roster" ? players.length : k === "invitations" ? invited.length : k === "officials" ? club.officials.length : undefined,
          }))}
        />
        {approved ? <Button href={`${base}/invite`} icon={<IconUserPlus size={20} aria-hidden="true" />}>{t("addPlayer")}</Button> : null}
      </div>

      <div className="mt-6">
        {tab === "roster" ? (
          players.length ? (
            <>
              <Iso fig={squadBench(players.length)} name="bench" className="mx-auto mb-4 max-w-md" />
              <Squad t={t} rows={players} clubId={club.club_id} tab="roster" action={t("remove")} numbers />
            </>
          ) : (
            <EmptyState wideArt art={<Iso fig={squadBench(0)} name="bench" />} title={t("noPlayers")}
              action={approved ? <Button href={`${base}/invite`} icon={<IconUserPlus size={20} aria-hidden="true" />}>{t("addPlayer")}</Button> : undefined}>
              {t("noPlayersText")}
            </EmptyState>
          )
        ) : null}
        {tab === "invitations" ? (
          invited.length ? (
            <Squad t={t} rows={invited} clubId={club.club_id} tab="invitations" action={t("withdraw")} />
          ) : (
            <EmptyState art={<KitRail />} title={t("noInvites")}>{t("noInvitesText")}</EmptyState>
          )
        ) : null}
        {tab === "officials" ? <Officials t={t} clubId={club.club_id} officials={club.officials} /> : null}
        {tab === "details" ? <Details t={t} club={club} base={base} /> : null}
      </div>
    </ClubShell>
  );
}

/** The squad as a squad: shirt, name, ID, status, one action each. */
function Squad({ t, rows, clubId, tab, action, numbers = false }: { t: T; rows: ClubRosterRow[]; clubId: string; tab: string; action: string; numbers?: boolean }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {rows.map((r) => {
        const unit = positionUnit(r.position);
        return (
          <li key={r.roster_id} className="flex flex-col gap-3 rounded-card bg-plate-bg p-3 text-plate-ink shadow-lift ring-1 ring-[color-mix(in_srgb,var(--plate-ink)_10%,transparent)]">
            <div className="flex items-start gap-3">
              {numbers && r.jersey_no !== null ? (
                <span className="grid size-12 shrink-0 place-items-center rounded-input bg-plate-accent font-display text-2xl font-extrabold italic text-boot">
                  <span className="sr-only">{t("jersey")} </span>{r.jersey_no}
                </span>
              ) : (
                <span className="grid size-12 shrink-0 place-items-center rounded-input bg-plate-accent text-boot" aria-hidden="true">
                  {unit ? <IconPosition position={unit} size={36} stroke={1.75} /> : <IconShirtSport size={28} />}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg font-extrabold uppercase italic leading-tight">{r.full_name}</p>
                {r.position ? <p className="text-xs text-plate-muted">{r.position}</p> : null}
                <p className="mt-0.5 whitespace-nowrap font-mono text-xs scoreboard-digits">{r.kuid}</p>
              </div>
            </div>
            {numbers ? (
              <form action={jerseyAction} className="flex items-end gap-2">
                <input type="hidden" name="club" value={clubId} />
                <input type="hidden" name="roster" value={r.roster_id} />
                <label className="flex-1 text-xs font-bold text-plate-muted">
                  {t("jersey")}
                  <input name="jersey_no" type="number" min={1} max={99} inputMode="numeric" defaultValue={r.jersey_no ?? ""}
                    aria-describedby={`jersey-hint-${r.roster_id}`}
                    className="mt-1 block w-full rounded-input border border-[color-mix(in_srgb,var(--plate-ink)_30%,transparent)] bg-plate-bg px-3 py-2 font-mono text-base text-plate-ink" />
                  <span id={`jersey-hint-${r.roster_id}`} className="sr-only">{t("jerseyHint")}</span>
                </label>
                <SubmitButton variant="ghost" size="md" block={false} className="text-plate-ink!" pendingLabel={t("updating")}>{t("jerseySave")}</SubmitButton>
              </form>
            ) : null}
            <div className="flex items-center justify-between gap-2">
              <Pill tone={r.state === "verified" ? "good" : r.state === "invited" ? "check" : "neutral"}
                icon={r.state === "verified" ? <IconShieldCheck size={16} aria-hidden="true" /> : undefined}>
                {t(`state.${r.state}`)}
              </Pill>
              <form action={removeAction}>
                <input type="hidden" name="club" value={clubId} />
                <input type="hidden" name="roster" value={r.roster_id} />
                <input type="hidden" name="tab" value={tab} />
                <SubmitButton variant="ghost" size="md" block={false} className="text-plate-ink!" pendingLabel={t("updating")}>{action}</SubmitButton>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** The club's officials (CEO minutes 7.3): who they are and their role. */
function Officials({ t, clubId, officials }: { t: T; clubId: string; officials: ClubOfficial[] }) {
  const roleName = (o: ClubOfficial) => (o.role === "other" && o.title ? o.title : t(`officials.roles.${o.role}`));
  return (
    <section aria-label={t("officials.title")} className="space-y-6">
      <p className="text-muted">{t("officials.intro")}</p>
      {officials.length ? (
        <ul className="grid gap-px overflow-hidden rounded-card border border-line bg-line">
          {officials.map((o) => (
            <li key={o.official_id} className="flex flex-wrap items-center justify-between gap-3 bg-bg p-3">
              <div className="min-w-0">
                <p className="font-bold">{o.full_name}</p>
                <p className="text-sm text-muted">{roleName(o)}</p>
              </div>
              <form action={removeOfficialAction}>
                <input type="hidden" name="club" value={clubId} />
                <input type="hidden" name="official" value={o.official_id} />
                <SubmitButton variant="ghost" size="md" block={false} pendingLabel={t("updating")}>{t("officials.remove")}</SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState art={<KitRail />} title={t("officials.none")}>{t("officials.noneText")}</EmptyState>
      )}
      <form action={addOfficialAction} className="space-y-4 rounded-card border border-line p-4">
        <input type="hidden" name="club" value={clubId} />
        <Field name="full_name" label={t("officials.name")}>
          {(a) => <Input {...a} required minLength={2} maxLength={120} autoComplete="off" />}
        </Field>
        <Field name="role" label={t("officials.role")}>
          {(a) => (
            <Select {...a} required defaultValue="">
              <option value="" disabled>{t("officials.role")}</option>
              {OFFICIAL_ROLES.map((r) => <option key={r} value={r}>{t(`officials.roles.${r}`)}</option>)}
            </Select>
          )}
        </Field>
        <Field name="title" label={t("officials.title2")} hint={t("officials.titleHint")} optional>
          {(a) => <Input {...a} maxLength={60} autoComplete="off" />}
        </Field>
        <SubmitButton block={false} pendingLabel={t("updating")}>{t("officials.add")}</SubmitButton>
      </form>
    </section>
  );
}

function Details({ t, club, base }: { t: T; club: ClubDashboard; base: string }) {
  const p = (club.profile ?? {}) as Record<string, unknown>;
  const s = (v: unknown): string | null => (v === null || v === undefined || v === "" ? null : String(v));
  const label = (map: Record<string, string>, v: unknown) => (s(v) ? (map[String(v)] ?? String(v)) : null);
  const groups = Array.isArray(p.age_groups) ? (p.age_groups as string[]).map((g) => AGE_GROUPS[g] ?? g).join(", ") : null;
  const rows: [string, string | null][] = [
    [t("fields.name"), club.name],
    [t("fields.short"), s(p.short_name)],
    [t("fields.kind"), label(CLUB_TYPES, p.type)],
    [t("fields.sport"), club.sport],
    [t("fields.category"), label(CATEGORIES, p.category)],
    [t("fields.ages"), groups],
    [t("fields.level"), Array.isArray(p.levels) ? (p.levels as string[]).map((l) => CLUB_LEVELS[l] ?? l).join(", ") : null],
    [t("fields.founded"), club.year_founded ? String(club.year_founded) : null],
    [t("fields.ground"), [s(p.ground_name), s(p.ground_address), s(p.town)].filter(Boolean).join(", ") || null],
    [t("fields.area"), club.lga_name],
    [t("fields.phone"), club.contact_phone],
    [t("fields.email"), s(p.club_email)],
    [t("fields.cac"), s(p.cac_number)],
    [t("fields.affiliation"), s(p.affiliation)],
    [t("fields.colours"), s(p.colours)],
    [t("fields.website"), s(p.website)],
    [t("fields.rep"), s(p.rep_role)],
    [t("fields.second"), s(p.official2_name) ? `${s(p.official2_name)} (${s(p.official2_role) ?? ""}), ${s(p.official2_phone) ?? ""}` : null],
  ];
  const missing = rows.some(([, v]) => v === null);
  return (
    <section aria-label={t("tabs.details")} className="space-y-4">
      {missing ? <Notice signal="yellow" title={t("incomplete")}><p>{t("incompleteText")}</p></Notice> : null}
      <dl className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k} className="bg-bg p-3">
            <dt className="text-xs font-bold uppercase tracking-widest text-muted">{k}</dt>
            <dd className={v ? "font-bold" : "text-muted"}>{v ?? t("notGiven")}</dd>
          </div>
        ))}
      </dl>
      <Button href={`${base}/edit`} variant="secondary">{t("edit")}</Button>
    </section>
  );
}
