import type { GetServerSideProps } from "next";

import { PublicDocument, translator } from "@/components/PublicDocument";
import { IconArrowRight, IconCash, IconCreditCard, IconMapPin, IconQrcode, IconSearch, IconShirtSport, IconUser } from "@/components/icons";
import { Iso } from "@/components/iso/Iso";
import { howCard, howRegister, howScan } from "@/components/iso/figures";
import { squadBench, varBooth } from "@/components/iso/scenes";
import { CentreCircle } from "@/components/pitch/PitchLines";
import { Button } from "@/components/ui/Button";
import { WithKuids } from "@/components/ui/Kuid";
import { PlayerCard } from "@/components/ui/PlayerCard";
import { Scoreboard } from "@/components/ui/Scoreboard";
import styles from "@/styles/home.module.css";
import { listLgas, type Lga } from "@/lib/api";

/**
 * The landing page (PUB-02). Most people arrive from a poster or a WhatsApp
 * forward, not a search. It answers what this is, what it costs and how to
 * start, then gets out of the way. Free comes first; the price appears only
 * as an optional, later step. Zero JavaScript.
 */
export const config = { runtime: "nodejs", unstable_runtimeJS: false };

type Props = { open: Lga[] };

// Drawn once per server process: they never change.
const HOW = [howRegister(), howCard(), howScan()];
const BOOTH = varBooth("under_review");
const BENCH = squadBench(7);

// Which LGAs are open changes as waves roll out; five minutes is fresh enough,
// and it spares the busiest page a call to the API on every visit.
const FRESH_MS = 5 * 60 * 1000;
let cached: { open: Lga[]; at: number } | null = null;

export const getServerSideProps: GetServerSideProps<Props> = async ({ res }) => {
  if (!cached || Date.now() - cached.at >= FRESH_MS) {
    try {
      cached = { open: (await listLgas()).filter((l) => l.is_open), at: Date.now() };
    } catch {
      // The page works without the list (or with the last one); it is a nicety.
    }
  }
  const open = cached?.open ?? [];
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  return { props: { open } };
};

export default function Home({ open }: Props) {
  const t = translator();
  const how = t.raw("home.how") as { title: string; text: string }[];
  const howIcons = [<IconUser key="u" />, <IconShirtSport key="s" />, <IconQrcode key="q" />];

  return (
    <PublicDocument mainClassName={`home-document ${styles.doc}`}>
      <div className="home-page">
        <section className="home-hero">
          <div className="home-hero__glow" aria-hidden="true" />
          <CentreCircle draw className="home-hero__pitch" />
          <div className="home-shell home-hero__layout">
            <div className="home-hero__copy">
              <p className="home-hero__eyebrow">
                <IconMapPin size={16} aria-hidden="true" />
                {t("home.eyebrow")}
              </p>
              <h1 className="home-hero__title">{t("home.title")}</h1>
              <p className="home-hero__lede">{t("home.lede")}</p>
              <div className="home-hero__actions">
                <Button href="/register" size="lg" className="home-hero__primary" iconAfter={<IconArrowRight size={20} aria-hidden="true" />}>
                  {t("home.register")}
                </Button>
                <Button href="/find" variant="secondary" size="lg" className="home-hero__secondary" icon={<IconSearch size={20} aria-hidden="true" />}>
                  {t("home.find")}
                </Button>
              </div>
              <p className="home-hero__note"><span aria-hidden="true" />{t("home.free")}</p>
            </div>
            <div className="home-hero__visual">
              <span className="home-hero__orbit home-hero__orbit--outer" aria-hidden="true" />
              <span className="home-hero__orbit home-hero__orbit--inner" aria-hidden="true" />
              <div className="home-hero__card-wrap">
                <p className="sr-only">{t("home.sampleLabel")}</p>
                <PlayerCard
                  as="div"
                  size="lg"
                  nameAs="p"
                  className="home-hero__player-card"
                  data={{
                    kuid: "KA-NG-JG-BKD-2026-000123",
                    fullName: "Ahmed Musa",
                    position: "Striker",
                    lgaName: "Birnin Kudu",
                    stateName: "Jigawa",
                    year: 2026,
                    verified: false,
                  }}
                  labels={{ idLabel: t("ui.idLabel"), verified: t("ui.verified"), photoAlt: "", noPhoto: t("ui.noPhoto") }}
                />
              </div>
              <div className="home-hero__float home-hero__float--top" aria-hidden="true">
                <span className="home-hero__float-icon"><IconQrcode size={19} /></span>
                <span><small>{t("home.sampleLabel")}</small><strong>{t("home.facts.life")}</strong></span>
              </div>
              <div className="home-hero__float home-hero__float--bottom" aria-hidden="true">
                <span className="home-hero__live-dot" />
                <span><small>{t("home.facts.cost")}</small><strong>{t("home.facts.costValue")}</strong></span>
              </div>
            </div>
          </div>
          <div className="home-shell home-hero__stats">
            <Scoreboard
              className="home-scoreboard"
              items={[
                { label: t("home.facts.cost"), value: t("home.facts.costValue"), accent: true },
                { label: t("home.facts.time"), value: t("home.facts.timeValue") },
                { label: t("home.facts.life"), value: t("home.facts.lifeValue") },
              ]}
            />
          </div>
        </section>

        <div className="home-shell home-content">
          <section aria-labelledby="how" className="home-section">
            <div className="home-section__heading">
              <p className="home-section__eyebrow">KAFRIADA NET</p>
              <h2 id="how">{t("home.howTitle")}</h2>
            </div>
            <ol className="home-steps">
              {how.map((step, i) => (
                <li key={step.title} className="home-step">
                  <div className="home-step__art"><Iso fig={HOW[i]} name={`how-${i + 1}`} className="mx-auto max-w-[17rem]" /></div>
                  <p className="home-step__title">
                    <span className="home-step__icon" aria-hidden="true">{howIcons[i]}</span>
                    <span><small>0{i + 1}</small>{step.title}</span>
                  </p>
                  <p className="home-step__text"><WithKuids text={step.text} /></p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="open" className="home-open-panel">
            <div className="home-open-panel__copy">
              <p className="home-section__eyebrow">{t("home.eyebrow")}</p>
              <h2 id="open">{t("home.openTitle")}</h2>
              <p>{open.length ? t("home.free") : t("home.openNone")}</p>
            </div>
            {open.length ? (
              <ul className="home-open-list">
                {open.map((l) => (
                  <li key={l.id}><span aria-hidden="true" />{l.name}</li>
                ))}
              </ul>
            ) : null}
          </section>

          <div className="home-feature-grid">
            <section aria-labelledby="verify" className="home-feature-card home-feature-card--verify">
              <div className="home-feature-card__art"><Iso fig={BOOTH} name="booth" className="mx-auto max-w-xs" /></div>
              <div className="home-feature-card__body">
                <p className="home-section__eyebrow">{t("home.payCard")} · {t("home.payCash")}</p>
                <h2 id="verify">{t("home.verifyTitle")}</h2>
                <p>{t("home.verifyText")}</p>
                <p className="home-feature-card__methods">
                  <span><IconCreditCard size={19} aria-hidden="true" /> {t("home.payCard")}</span>
                  <span><IconCash size={19} aria-hidden="true" /> {t("home.payCash")}</span>
                </p>
              </div>
            </section>
            <section aria-labelledby="clubs" className="home-feature-card home-feature-card--clubs">
              <div className="home-feature-card__art"><Iso fig={BENCH} name="bench" className="mx-auto max-w-xs" /></div>
              <div className="home-feature-card__body">
                <h2 id="clubs">{t("home.clubsTitle")}</h2>
                <p>{t("home.clubsText")}</p>
                <Button href="/clubs/register" variant="secondary" className="home-feature-card__button" icon={<IconShirtSport size={20} aria-hidden="true" />}>
                  {t("home.clubsAction")}
                </Button>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* The one action, always in reach on a phone. */}
      <div className="home-mobile-cta">
        <Button href="/register" size="lg" block>{t("home.register")}</Button>
      </div>
    </PublicDocument>
  );
}
