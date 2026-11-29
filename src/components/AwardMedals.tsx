"use client";
import { parseAwards, type Detail } from "@/lib/details";

/** Distinct Oscar knight statuette: standing straight holding a crusader's sword on a reel base. */
function OscarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="4.2" r="2" fill="currentColor" />
      <path
        fill="currentColor"
        d="M9.2 7.2c0-.6.5-1 1.2-1h3.2c.7 0 1.2.4 1.2 1l-.7 5.3-.9 4.5h-2.4l-.9-4.5-.7-5.3z"
      />
      <path fill="currentColor" d="M8.5 17.5h7v1.5h-7zM7 19.5h10v2H7z" />
      <path stroke="#1f070a" strokeWidth="1" strokeLinecap="round" d="M12 8.2v7.8" />
    </svg>
  );
}

/** Distinct Emmy winged woman statuette: raising an atom sphere aloft with angel wings behind. */
function EmmyIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="15.5" cy="4.5" r="2.3" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <ellipse
        cx="15.5"
        cy="4.5"
        rx="2.3"
        ry=".9"
        fill="none"
        stroke="currentColor"
        strokeWidth=".9"
        transform="rotate(35 15.5 4.5)"
      />
      <path
        fill="currentColor"
        d="M10.5 7.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm-5-1.5c2.2.3 4 1.8 4.8 3.8l-1.6 1.2C7.4 9.5 6 8.3 4.5 7.8L5.5 6zm4.2 4.2l3.8-3.4.9.9-3.1 3.5-.7 5.8h-2l.4-4.6-1.8-1.4.7-.8zm-2.2 7.3h9v1.4h-9zm-1.5 2h12v1.8H6z"
      />
    </svg>
  );
}

/** Gold medal with ribbon and star for non-Oscar/Emmy award wins. The "Complete" stamp of a finished section uses it too. */
export function GoldMedalIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" opacity=".6" d="M7.5 2h3.5l1.5 4.2-2.5 1.5zM16.5 2H13l-1.5 4.2 2.5 1.5z" />
      <circle cx="12" cy="14" r="6.2" fill="currentColor" />
      <path
        fill="#3b2500"
        d="M12 10.2l1.1 2.3 2.5.3-1.8 1.8.4 2.5-2.2-1.2-2.2 1.2.4-2.5-1.8-1.8 2.5-.3z"
      />
    </svg>
  );
}

/** Laurel wreath for Oscar/Emmy nominations. */
function LaurelIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M8 4.5c-3.2 4-3.2 10 2.2 14.5M16 4.5c3.2 4 3.2 10-2.2 14.5" />
        <path d="M6.7 8.5l-2-1M6 12.2l-2.2.2M7 15.8l-2 1M17.3 8.5l2-1M18 12.2l2.2.2M17 15.8l2 1" />
      </g>
    </svg>
  );
}

/**
 * Overlapping Oscar / Emmy winner medals straddling the top-right edge of Grid & Story Timeline posters.
 * Only renders when the title has won at least 1 Oscar or Primetime Emmy.
 */
export function PosterMedals({ detail }: { detail?: Detail | null }) {
  const info = parseAwards(detail?.awards);
  if (!info || (!info.oscarWins && !info.emmyWins)) return null;
  const label = info.oscarWins
    ? `Won ${info.oscarWins} Oscar${info.oscarWins > 1 ? "s" : ""}`
    : `Won ${info.emmyWins} Primetime Emmy${info.emmyWins > 1 ? "s" : ""}`;
  return (
    <span className="mstack" title={info.raw} aria-label={label}>
      {Array.from({ length: info.oscarWins }, (_, i) => (
        <span key={`o${i}`} className="amd osc">
          <OscarIcon />
          <i className="spk s1" />
          <i className="spk s2" />
        </span>
      ))}
      {Array.from({ length: info.emmyWins }, (_, i) => (
        <span key={`e${i}`} className="amd emm">
          <EmmyIcon />
          <i className="spk s1" />
          <i className="spk s2" />
        </span>
      ))}
    </span>
  );
}

/**
 * Award & nomination pill badges/tags for List View info rows (`.lawd`, on its own line).
 */
export function AwardBadges({ detail }: { detail?: Detail | null }) {
  const info = parseAwards(detail?.awards);
  if (!info) return null;
  return (
    <div className="lawd">
      {info.oscarWins > 0 && (
        <span className="abdg b-osc" title={info.raw}>
          <OscarIcon />
          {info.oscarWins} Oscar{info.oscarWins > 1 ? "s" : ""}
          <i className="spk s1" />
          <i className="spk s2" />
        </span>
      )}
      {info.emmyWins > 0 && (
        <span className="abdg b-emm" title={info.raw}>
          <EmmyIcon />
          {info.emmyWins} Emmy{info.emmyWins > 1 ? "s" : ""}
          <i className="spk s1" />
          <i className="spk s2" />
        </span>
      )}
      {info.oscarNoms > 0 && (
        <span className="abdg b-on-osc" title={info.raw}>
          <LaurelIcon />
          {info.oscarNoms} Oscar nom{info.oscarNoms > 1 ? "s" : ""}
        </span>
      )}
      {info.emmyNoms > 0 && (
        <span className="abdg b-on-emm" title={info.raw}>
          <LaurelIcon />
          {info.emmyNoms} Emmy nom{info.emmyNoms > 1 ? "s" : ""}
        </span>
      )}
      {info.otherWins > 0 && (
        <span className="abdg b-gd" title={info.raw}>
          <GoldMedalIcon />
          {info.otherWins} win{info.otherWins > 1 ? "s" : ""}
        </span>
      )}
      {info.otherNoms > 0 && (
        <span className="abdg b-nm" title={info.raw}>
          {info.otherNoms} nom{info.otherNoms > 1 ? "s" : ""}
        </span>
      )}
    </div>
  );
}
