const RED = "#F2133C";

/** A thick white outline made of shadows: works on text in every browser. */
function outline(w: number): string {
  const steps = 16;
  const out: string[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    out.push(`${(Math.cos(a) * w).toFixed(2)}px ${(Math.sin(a) * w).toFixed(2)}px 0 #fff`);
  }
  return out.join(",");
}

/** Dotless i with a small heart where the dot would be. */
function HeartI({ size }: { size: number }) {
  return (
    <span style={{ position: "relative", display: "inline-block" }}>
      ı
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "50%",
          top: "0.07em",
          transform: "translateX(-50%)",
          fontSize: "0.4em",
          lineHeight: 1,
          color: RED,
          textShadow: outline(Math.max(1.5, size * 0.05)),
        }}
      >
        ♥
      </span>
    </span>
  );
}

/** "Sbrini." with heart dots and a white outline. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <div
      role="img"
      aria-label="Sbrini"
      style={{
        fontSize: size,
        fontWeight: 900,
        letterSpacing: "-0.03em",
        lineHeight: 1,
        color: "var(--ink)",
        textShadow: outline(Math.max(2, size * 0.1)),
        whiteSpace: "nowrap",
        paddingTop: "0.2em",
      }}
    >
      <span aria-hidden="true">
        Sbr
        <HeartI size={size} />
        n
        <HeartI size={size} />
        <span style={{ color: RED, fontSize: "0.48em", marginLeft: "0.05em" }}>♥</span>
      </span>
    </div>
  );
}
