"use client";

import { useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { PROFILE_FIXTURES, type ProfileFixture } from "./fixtures";
import { PROFILE_SPORTS, PROFILE_THEME, type SportFilter } from "./profileTheme";
import { SportScene } from "./SportScene";

export function ProfileHub({ initialSport }: { initialSport: SportFilter }) {
  const router = useRouter();
  const [sport, setSport] = useState<SportFilter>(initialSport);
  const [activeIndex, setActiveIndex] = useState(0);
  const startX = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const profiles = useMemo(
    () => sport === "All" ? PROFILE_FIXTURES : PROFILE_FIXTURES.filter((profile) => profile.sport === sport),
    [sport],
  );
  const active = profiles[activeIndex] ?? profiles[0];
  const step = 360 / Math.max(profiles.length, 1);
  const radius = profiles.length > 1 ? Math.max(245, 155 / Math.tan(Math.PI / profiles.length)) : 0;

  const chooseSport = (next: SportFilter) => {
    setSport(next);
    setActiveIndex(0);
  };
  const move = (direction: number) => {
    setActiveIndex((index) => (index + direction + profiles.length) % profiles.length);
  };
  const openProfile = (profile: ProfileFixture = active) => {
    router.push(`/profiles/${encodeURIComponent(profile.id)}?sport=${encodeURIComponent(sport)}`);
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (startX.current === null) return;
    const delta = event.clientX - startX.current;
    startX.current = null;
    if (Math.abs(delta) > 42) {
      suppressClick.current = true;
      move(delta < 0 ? 1 : -1);
      window.setTimeout(() => { suppressClick.current = false; }, 0);
    }
  };

  if (!active) return null;

  const ringStyle = { "--ring-radius": `${radius}px` } as CSSProperties;

  return (
    <div className="profiles-screen">
      <div className="profiles-shell">
        <header className="profiles-topline">
          <a className="profiles-brand" href="/">KAFRIADA CORE</a>
          <span className="profiles-topline__hint">Sports identity · Nigeria</span>
        </header>

        <section className="profiles-heading" aria-labelledby="profiles-title">
          <p className="profiles-eyebrow">Profile rooms</p>
          <h1 className="profiles-title" id="profiles-title">Meet the people<br />behind the game.</h1>
          <p className="profiles-lede">Explore player, coach, team, club and organisation profiles across five sports.</p>
        </section>

        <nav className="profile-filters" aria-label="Filter profiles by sport">
          {PROFILE_SPORTS.map((item) => (
            <button key={item} className="profile-filter" type="button" aria-pressed={sport === item} onClick={() => chooseSport(item)}>
              {item}
            </button>
          ))}
        </nav>

        <section className="profile-hub" aria-label="Profile carousel">
          <div
            className="profile-ring-stage"
            onPointerDown={(event) => { startX.current = event.clientX; event.currentTarget.setPointerCapture(event.pointerId); }}
            onPointerUp={onPointerUp}
            onPointerCancel={() => { startX.current = null; }}
          >
            <motion.div
              className="profile-ring"
              style={ringStyle}
              animate={{ rotateY: -activeIndex * step }}
              transition={{ type: "spring", stiffness: PROFILE_THEME.motion.springStiffness, damping: PROFILE_THEME.motion.springDamping }}
            >
              {profiles.map((profile, index) => (
                <div
                  key={profile.id}
                  className={`profile-ring-card${activeIndex === index ? " is-active" : ""}`}
                  style={{ "--ring-angle": `${index * step}deg` } as CSSProperties}
                  aria-hidden={activeIndex !== index}
                >
                  <button
                    className="profile-ring-card__button"
                    type="button"
                    aria-label={`${activeIndex === index ? "Open" : "Select"} ${profile.type} profile for ${profile.name}`}
                    aria-pressed={activeIndex === index}
                    tabIndex={activeIndex === index ? 0 : -1}
                    onClick={() => {
                      if (suppressClick.current) return;
                      if (activeIndex === index) openProfile(profile);
                      else setActiveIndex(index);
                    }}
                  >
                    <SportScene sport={profile.sport} className="profile-ring-card__scene" />
                    <span className="profile-ring-card__body">
                      <span className="profile-ring-card__kind">{profile.type}</span>
                      <span className="profile-ring-card__name">{profile.name}</span>
                      <span className="profile-ring-card__subline">{profile.subline}</span>
                      <span className="profile-ring-card__sport">{profile.sport}</span>
                      {activeIndex === index ? <span className="profile-ring-card__open">Open this room&nbsp; ↗</span> : null}
                    </span>
                  </button>
                </div>
              ))}
            </motion.div>
            <div className="profile-ring-controls" aria-hidden="false">
              <button className="profile-arrow" type="button" aria-label="Previous profile" onClick={() => move(-1)}>‹</button>
              <button className="profile-arrow" type="button" aria-label="Next profile" onClick={() => move(1)}>›</button>
            </div>
          </div>

          <div className="profile-ring-meta">
            <span className="profile-ring-meta__count" aria-live="polite">{activeIndex + 1} / {profiles.length}</span>
            <div className="profile-dots" aria-label="Choose profile">
              {profiles.map((profile, index) => (
                <button key={profile.id} className="profile-dot" type="button" aria-label={`Show ${profile.name}`} aria-current={activeIndex === index} onClick={() => setActiveIndex(index)} />
              ))}
            </div>
          </div>
          <p className="sr-only" aria-live="polite">Showing {active.name}, {active.type}, {active.sport}</p>
          <div className="profile-open-row">
            <button className="profile-open-button" type="button" onClick={() => openProfile()}>
              Open door <span aria-hidden="true">↗</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
