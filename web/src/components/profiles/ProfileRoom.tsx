"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { motion, useReducedMotion, useSpring } from "framer-motion";
import { useRouter } from "next/navigation";
import { PROFILE_FIXTURES, type ProfileFixture } from "./fixtures";
import { PROFILE_THEME, type SportFilter } from "./profileTheme";
import { SportScene } from "./SportScene";

const SECTION_GLYPHS: Record<ProfileFixture["sections"][number]["icon"], string> = {
  profile: "◉", stats: "▥", history: "↗", verify: "✓", team: "♙", plan: "▤", tactics: "⌘", certificate: "✦",
};

export function ProfileRoom({ profile, initialSport }: { profile: ProfileFixture; initialSport: SportFilter }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const rotateX = useSpring(0, { stiffness: PROFILE_THEME.motion.springStiffness, damping: PROFILE_THEME.motion.springDamping });
  const rotateY = useSpring(0, { stiffness: PROFILE_THEME.motion.springStiffness, damping: PROFILE_THEME.motion.springDamping });
  const cardRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const profiles = initialSport === "All" ? PROFILE_FIXTURES : PROFILE_FIXTURES.filter((item) => item.sport === initialSport);
  const currentIndex = Math.max(0, profiles.findIndex((item) => item.id === profile.id));
  const nextProfile = profiles[(currentIndex + 1) % profiles.length] ?? profile;
  const roomStyle = { "--profile-accent": PROFILE_THEME.sports[profile.sport] } as CSSProperties;
  const identityStyle = { rotateX, rotateY, transformPerspective: 1000 };
  const roomMotion = closing ? { opacity: 0, scale: 0.96, z: -80 } : entered ? { opacity: 1, scale: 1, z: 0 } : { opacity: 0, scale: 0.96, z: -80 };
  const roomTransition = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: PROFILE_THEME.motion.springStiffness, damping: PROFILE_THEME.motion.springDamping, delay: entered && !closing ? PROFILE_THEME.motion.contentDelay / 1000 : 0 };

  useEffect(() => {
    if (reduceMotion) {
      rotateX.set(0);
      rotateY.set(0);
    }
  }, [reduceMotion, rotateX, rotateY]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setEntered(true));
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeToHub();
    };
    window.addEventListener("keydown", onKey);
    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.gamma === null || event.beta === null || !bannerRef.current) return;
      const x = Math.max(-1, Math.min(1, event.gamma / 30));
      const y = Math.max(-1, Math.min(1, (event.beta - 35) / 35));
      bannerRef.current.style.setProperty("--parallax-x", `${-x * 11}px`);
      bannerRef.current.style.setProperty("--parallax-y", `${-y * 8}px`);
    };
    window.addEventListener("deviceorientation", onOrientation);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("deviceorientation", onOrientation);
      if (exitTimer.current) clearTimeout(exitTimer.current);
    };
    // The close action is stable for this room instance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function closeToHub() {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    exitTimer.current = setTimeout(() => {
      router.push(`/profiles?sport=${encodeURIComponent(initialSport)}`);
    }, reduced ? 0 : PROFILE_THEME.motion.doorDuration);
  }

  function walkToNext() {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    exitTimer.current = setTimeout(() => {
      router.push(`/profiles/${encodeURIComponent(nextProfile.id)}?sport=${encodeURIComponent(initialSport)}`);
    }, reduced ? 0 : PROFILE_THEME.motion.doorDuration);
  }

  function tiltCard(event: PointerEvent<HTMLDivElement>) {
    const card = cardRef.current;
    if (!card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    rotateX.set(-y * PROFILE_THEME.motion.tiltX);
    rotateY.set(x * PROFILE_THEME.motion.tiltY);
    card.style.setProperty("--glare-x", `${(x + .5) * 100}%`);
    card.style.setProperty("--glare-y", `${(y + .5) * 100}%`);
  }

  function resetTilt() {
    const card = cardRef.current;
    if (!card) return;
    rotateX.set(0);
    rotateY.set(0);
    card.style.setProperty("--glare-x", "50%");
    card.style.setProperty("--glare-y", "50%");
  }

  function parallax(event: PointerEvent<HTMLDivElement>) {
    const banner = bannerRef.current;
    if (!banner || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = banner.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    banner.style.setProperty("--parallax-x", `${-x * 14}px`);
    banner.style.setProperty("--parallax-y", `${-y * 9}px`);
  }

  function resetParallax() {
    bannerRef.current?.style.setProperty("--parallax-x", "0px");
    bannerRef.current?.style.setProperty("--parallax-y", "0px");
  }

  return (
    <div className={`profile-room is-open${entered ? " has-entered" : ""}${closing ? " is-closing" : ""}`} style={roomStyle}>
      <motion.div className="profile-room__content" initial={{ opacity: 0, scale: 0.96, z: -80 }} animate={roomMotion} transition={roomTransition}>
        <div className="profile-room__topbar">
          <button className="profile-back" type="button" onClick={closeToHub}><span aria-hidden="true">←</span> Back to profiles</button>
          <span className="profile-room__step">Room {currentIndex + 1} of {profiles.length}</span>
        </div>

        <article className="profile-room__inner" aria-labelledby="profile-room-title">
          <div className="profile-room__banner" ref={bannerRef} onPointerMove={parallax} onPointerLeave={resetParallax}>
            <SportScene sport={profile.sport} />
            <span className="profile-room__sport">{profile.sport}</span>
          </div>

          <motion.div className="profile-identity-card" ref={cardRef} style={identityStyle} onPointerMove={tiltCard} onPointerLeave={resetTilt}>
            <div className="profile-crest" aria-hidden="true">{profile.initials}</div>
            <div className="profile-identity__body">
              <p className="profile-identity__type">{profile.type}</p>
              <h1 className="profile-identity__name" id="profile-room-title">{profile.name}</h1>
              <p className="profile-identity__subline">{profile.subline}</p>
              <div className="profile-tags" aria-label="Profile highlights">
                {profile.tags.slice(0, 3).map((tag) => <span className="profile-tag" key={tag}>{tag}</span>)}
              </div>
            </div>
          </motion.div>

          <section className="profile-room__section" aria-labelledby="profile-stat-heading">
            <h2 className="profile-room__section-title" id="profile-stat-heading">At a glance</h2>
            <div className="profile-stats">
              {profile.stats.slice(0, 3).map((stat) => <StatTile key={stat.label} label={stat.label} value={stat.value} />)}
            </div>
          </section>

          <section className="profile-room__section" aria-labelledby="profile-sections-heading">
            <h2 className="profile-room__section-title" id="profile-sections-heading">Explore this room</h2>
            <ul className="profile-sections">
              {profile.sections.map((section) => (
                <li className="profile-section-row" key={section.label}>
                  <span className="profile-section-row__icon" aria-hidden="true">{SECTION_GLYPHS[section.icon]}</span>
                  <span className="profile-section-row__text">
                    <span className="profile-section-row__label">{section.label}</span>
                    <span className="profile-section-row__meta">{section.meta}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <div className="profile-walk-row">
            <button className="profile-open-button" type="button" onClick={walkToNext}>
              Walk to next room <span aria-hidden="true">→</span>
            </button>
          </div>
        </article>
      </motion.div>

      <div className="profile-doors" aria-hidden="true">
        <div className="profile-door profile-door--left" />
        <div className="profile-door profile-door--right" />
      </div>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: number }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCurrent(value);
      return;
    }
    const start = window.performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / PROFILE_THEME.motion.counterDuration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrent(value * eased);
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);

  const display = Number.isInteger(value) ? Math.round(current).toLocaleString() : current.toFixed(1);
  return <div className="profile-stat"><span className="profile-stat__value">{display}</span><span className="profile-stat__label">{label}</span></div>;
}
