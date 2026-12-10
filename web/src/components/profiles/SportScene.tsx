import type { CSSProperties } from "react";
import { sportAccent } from "./profileTheme";

type Props = { sport: string; className?: string };

/** A single restrained SVG scene is shared by ring thumbnails and room banners. */
export function SportScene({ sport, className = "" }: Props) {
  const accent = sportAccent(sport);
  const style = { "--scene-accent": accent } as CSSProperties;

  return (
    <div className={`sport-scene sport-scene--${sport.toLowerCase()} ${className}`} style={style} aria-hidden="true">
      <svg className="sport-scene__art" viewBox="0 0 900 360" preserveAspectRatio="xMidYMid slice" focusable="false">
        {sport === "Football" ? <FootballScene />
          : sport === "Basketball" ? <BasketballScene />
            : sport === "Athletics" ? <AthleticsScene />
              : sport === "Volleyball" ? <VolleyballScene />
                : sport === "Tennis" ? <TennisScene /> : <FallbackScene />}
      </svg>
      <div className="sport-scene__shade" />
    </div>
  );
}

function FootballScene() {
  return (
    <>
      <path className="scene-surface" d="M0 110H900V360H0z" />
      <path className="scene-stripe" d="M70 110h112v250H70zm224 0h112v250H294zm224 0h112v250H518zm224 0h112v250H742z" />
      <g className="scene-markings">
        <path d="M0 235h900M450 110v250M450 178a57 57 0 1 0 0 114a57 57 0 1 0 0-114M0 166h130v138H0m900 0H770V166h130" />
        <path d="M34 0l98 110M866 0l-98 110" />
      </g>
      <g className="scene-lights"><circle cx="130" cy="62" r="24" /><circle cx="770" cy="62" r="24" /><path d="M130 82v28m640-28v28" /></g>
      <g className="scene-crowd"><path d="M0 105h900" />{Array.from({ length: 31 }, (_, i) => <circle key={i} cx={18 + i * 29} cy={82 + (i % 3) * 7} r="2" />)}</g>
    </>
  );
}

function BasketballScene() {
  return (
    <>
      <path className="scene-surface" d="M0 0h900v360H0z" />
      <path className="scene-markings" d="M0 36h900v288H0zM450 36v288M450 108a108 108 0 1 0 0 144a108 108 0 1 0 0-144M0 104h180v152H0m900 0H720V104h180M0 155h75v50H0m900 0h-75v-50h75" />
      <path className="scene-key" d="M0 132h90v96H0m900 0h-90v-96h90" />
      <g className="scene-hoop"><path d="M90 180h32m686 0h-32M122 180v-54m656 54v-54" /><circle cx="122" cy="180" r="12" /><circle cx="778" cy="180" r="12" /></g>
      <path className="scene-light-beam" d="M130 0v36m640-36v36" />
    </>
  );
}

function AthleticsScene() {
  return (
    <>
      <path className="scene-sky" d="M0 0h900v135H0z" />
      <path className="scene-infield" d="M0 135h900v225H0z" />
      <path className="scene-track" d="M0 212h900v148H0z" />
      <g className="scene-markings"><path d="M0 232h900M0 265h900M0 298h900M0 331h900M80 212v148m90-148v148" /><path d="M260 212q260 156 520 0M230 212q260 190 550 0" /></g>
      <path className="scene-start" d="M135 212v148" />
      <g className="scene-lights"><circle cx="130" cy="62" r="21" /><circle cx="770" cy="62" r="21" /><path d="M130 82v45m640-45v45" /></g>
    </>
  );
}

function VolleyballScene() {
  return (
    <>
      <path className="scene-sky" d="M0 0h900v90H0z" />
      <path className="scene-surface" d="M0 90h900v270H0z" />
      <path className="scene-markings" d="M75 110h750v220H75zM450 110v220M260 110v220m380-220v220" />
      <path className="scene-net" d="M450 96v250M436 104h28m-28 18h28m-28 18h28m-28 18h28m-28 18h28m-28 18h28m-28 18h28m-28 18h28m-28 18h28m-28 18h28m-28 18h28" />
      <path className="scene-light-beam" d="M110 35h680M140 0v90m620-90v90" />
    </>
  );
}

function TennisScene() {
  return (
    <>
      <path className="scene-surface" d="M0 0h900v360H0z" />
      <path className="scene-court" d="M104 36h692v288H104z" />
      <path className="scene-markings" d="M104 36h692v288H104zM190 36v288m520-288v288M190 108h520v144H190zM450 108v144m-260-72h520" />
      <path className="scene-net" d="M450 108v144M440 108h20m-20 20h20m-20 20h20m-20 20h20m-20 20h20m-20 20h20m-20 20h20" />
      <path className="scene-light-beam" d="M80 0v36m740-36v36" />
    </>
  );
}

function FallbackScene() {
  return (
    <>
      <path className="scene-surface" d="M0 0h900v360H0z" />
      <path className="scene-markings" d="M50 76h800v248H50zM450 76v248m0-180a56 56 0 1 0 0 112a56 56 0 1 0 0-112" />
    </>
  );
}
