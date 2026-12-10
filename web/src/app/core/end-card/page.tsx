import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { CORE_THEME_STYLE } from "@/components/core/coreTheme";
import { CORE_MOTION_STYLE } from "@/components/core/coreMotion";

export const metadata = { title: "KAFRIADA CORE" };

/** Standalone closing/splash card from build.md, with a clear route back in. */
export default function CoreEndCardPage() {
  return (
    <section className="core-end-card" style={{ ...CORE_THEME_STYLE, ...CORE_MOTION_STYLE }}>
      <div className="core-end-card__glow" aria-hidden="true" />
      <Logo variant="mark" className="core-end-card__logo" />
      <p className="core-end-card__brand">KAFRIADA <span>CORE</span></p>
      <h1>One Account.<br />One Athlete Identity.<br />One Ecosystem.</h1>
      <p className="core-end-card__tagline">Let’s Technologize Africa.</p>
      <Link href="/core/home" className="core-end-card__cta">Continue to CORE</Link>
      <small>Kowaguru Technology Limited</small>
    </section>
  );
}
