"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { category, coverLabel, formatDate, typeLabel, type Title } from "@/lib/catalog";
import { coverColors, coverIcon } from "@/lib/icons";
import { STATUS_LABEL, type StatusCode } from "@/lib/progress";

interface Props {
  title: Title;
  status: StatusCode | "";
  note?: string;
  image?: string;
  /** Large covers (drawer header) skip the status badge. */
  plain?: boolean;
}

export default function Cover({ title, status, note, image, plain }: Props) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [image]);
  const [c1, c2] = coverColors(title);
  const showImg = Boolean(image) && !broken;
  const badge = title.upcoming
    ? `Out ${formatDate(title.date)}`
    : status === "p"
      ? note || "Watching"
      : status
        ? STATUS_LABEL[status]
        : "";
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
      <span className="tlb">{typeLabel(title)}</span>
      <span className="yr">{coverLabel(title)}</span>
      <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: coverIcon(title) }} />
      {!plain && (
        <span className="bd">
          <span>{badge}</span>
        </span>
      )}
    </div>
  );
}
