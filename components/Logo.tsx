import { useId } from "react";

const RED = "#F2133C";

/** Dotless i with a small heart where the dot would be. */
function HeartI() {
  return (
    <span style={{ position: "relative", display: "inline-block" }}>
      ı
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "50%",
          top: "-0.04em",
          transform: "translateX(-50%)",
          fontSize: "0.4em",
          lineHeight: 1,
          color: RED,
        }}
      >
        ♥
      </span>
    </span>
  );
}

/**
 * "Sbrini" with heart dots. One white outline wraps the whole word, hearts
 * included, like a sticker: an SVG filter grows the word's shape and paints it
 * white behind the letters.
 */
export function Logo({ size = 30 }: { size?: number }) {
  const id = "outline" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const r = Math.max(2, Math.round(size * 0.1));
  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
        <filter id={id} x="-20%" y="-40%" width="140%" height="180%" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius={r} result="grown" />
          <feGaussianBlur in="grown" stdDeviation={r * 0.5} result="soft" />
          <feComponentTransfer in="soft" result="shape">
            <feFuncA type="table" tableValues="0 0 1 1 1 1" />
          </feComponentTransfer>
          <feFlood floodColor="#FFFCF5" />
          <feComposite in2="shape" operator="in" result="outline" />
          <feMerge>
            <feMergeNode in="outline" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </svg>
      <div
        role="img"
        aria-label="Sbrini"
        style={{
          display: "inline-block",
          fontSize: size,
          fontWeight: 900,
          letterSpacing: "-0.03em",
          lineHeight: 1,
          color: "var(--ink)",
          whiteSpace: "nowrap",
          padding: `0.2em ${r}px ${r}px`,
          filter: `url(#${id})`,
        }}
      >
        <span aria-hidden="true">
          Sbr
          <HeartI />
          n
          <HeartI />
          <span style={{ color: RED, fontSize: "0.48em", marginLeft: "0.05em" }}>♥</span>
        </span>
      </div>
    </>
  );
}
