"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { category, typeLabel, type Title } from "@/lib/catalog";
import { coverColors, coverIcon } from "@/lib/icons";
import type { StatusCode } from "@/lib/progress";

interface Props {
  title: Title;
  status?: StatusCode | "";
  note?: string;
  image?: string;
  plain?: boolean;
  /** Adult age rating ("R", "TV-MA") shown as a small tag joined to the type label. */
  age?: string | null;
}

export default function Cover({ title, image, age }: Props) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [image]);
  const [c1, c2] = coverColors(title);
  const showImg = Boolean(image) && !broken;
  return (
    <div
      className={`cv ct-${category(title)}${showImg ? " hasimg" : ""}`}
      data-id={title.id}
      style={{ "--c1": c1, "--c2": c2 } as CSSProperties}
    >
      <span className="frm" aria-hidden="true" />
      {showImg && (
        // Remote poster links are user supplied, so a plain <img> is used (no optimisation proxy).
        // eslint-disable-next-line @next/next/no-img-element
        <img className="ph" alt="" referrerPolicy="no-referrer" loading="lazy" src={image} onError={() => setBroken(true)} />
      )}
      {/* The age tag sits inside the cover, so a skipped title greys it out with the rest of the poster. */}
      <span className="tlb">
        {typeLabel(title)}
        {age && (
          <i className="agt" title={`Rated ${age}`} aria-label={`Rated ${age}`}>
            {age}
          </i>
        )}
      </span>
      <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: coverIcon(title) }} />
    </div>
  );
}
