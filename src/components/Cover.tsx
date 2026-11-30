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
  /** Adult age rating ("R", "TV-MA"). The tag joined to the type label reads "18+" for both; the tooltip names the rating. */
  age?: string | null;
  /** IMDb rating shown in the poster's top-left corner (Grid and Timeline). */
  imdb?: string | null;
  /** Fan favorite label from fanFavorite(); when set, the rating badge shines gold. */
  fav?: string | null;
  /** Logo link for the bottom-left corner (the Avengers logo on the Avengers movies, Grid and Timeline). */
  logo?: string | null;
}

export default function Cover({ title, image, age, imdb, fav, logo }: Props) {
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
      {/* The top-left corner column: the type label on the poster edge, the IMDb rating right below it.
          Both sit inside the cover, so a skipped title greys them out with the rest of the poster. */}
      <span className="tlc">
        <span className="tlb">
          {typeLabel(title)}
          {age && (
            <i className="agt" title={`18+ · Rated ${age}`} aria-label={`18+, rated ${age}`}>
              18+
            </i>
          )}
        </span>
        {imdb && (
          <span className={`ib${fav ? " fav" : ""}`} title={fav ?? "IMDb rating"} aria-label={`IMDb rating ${imdb}`}>
            <b aria-hidden="true">★</b>
            {imdb}
          </span>
        )}
      </span>
      {logo && (
        // An external logo link, like the posters, so a plain <img>. If the link fails, the corner stays empty.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="avl"
          src={logo}
          alt="Avengers"
          title="Avengers"
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      )}
      <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: coverIcon(title) }} />
    </div>
  );
}
