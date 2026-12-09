/*
 * Sbrini icons: thick rounded black outline with a small break in it, and a
 * soft colour fill that covers the top of the shape and stops on a curve.
 * Drawn for Sbrini, in the spirit of the "colour omission" reference style.
 */

const SHAPES = {
  heart: "M12 20.5C6.5 16.7 3.5 13.3 3.5 9.6 3.5 6.8 5.6 4.6 8.2 4.6c1.6 0 3 .8 3.8 2.1.8-1.3 2.2-2.1 3.8-2.1 2.6 0 4.7 2.2 4.7 5 0 3.7-3 7.1-8.5 10.9z",
  star: "M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z",
  pin: "M12 21.3s-7-6.2-7-11.3a7 7 0 0 1 14 0c0 5.1-7 11.3-7 11.3z",
  list: "M6 4.2h12a2.3 2.3 0 0 1 2.3 2.3v11a2.3 2.3 0 0 1-2.3 2.3H6a2.3 2.3 0 0 1-2.3-2.3v-11A2.3 2.3 0 0 1 6 4.2z",
  search: "M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z",
  mic: "M9 6.2a3 3 0 0 1 6 0v4.6a3 3 0 0 1-6 0z",
  chat: "M6.5 4.5h11a3 3 0 0 1 3 3v6.5a3 3 0 0 1-3 3H11l-4.5 3.3v-3.3h0a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3z",
} as const;

const EXTRA: Partial<Record<keyof typeof SHAPES, string>> = {
  pin: "M12 7.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8z",
  list: "M7.8 9.4h8.4M7.8 13.6h5.4",
  search: "M15.4 15.4l4.6 4.6",
  mic: "M5.6 10.8a6.4 6.4 0 0 0 12.8 0M12 17.4v3",
  chat: "M8.5 10.8h.01M12 10.8h.01M15.5 10.8h.01",
};

/* Where the break in the outline sits, as a share of the outline's length. */
const GAP_AT: Record<keyof typeof SHAPES, number> = {
  heart: 72,
  star: 55,
  pin: 64,
  list: 60,
  search: 40,
  mic: 30,
  chat: 70,
};

export const ICON_FILLS: Record<keyof typeof SHAPES, string> = {
  heart: "#FFB3C1",
  star: "#FFD98A",
  pin: "#9FDCF5",
  list: "#BFE8C9",
  search: "#FFD98A",
  mic: "#FFB3C1",
  chat: "#C9B6FF",
};

export type IconName = keyof typeof SHAPES;

export function SbIcon({
  name,
  size = 26,
  stroke = "currentColor",
  fill,
  fillOpacity = 1,
  strokeWidth = 2.3,
}: {
  name: IconName;
  size?: number;
  stroke?: string;
  fill?: string | null;
  fillOpacity?: number;
  strokeWidth?: number;
}) {
  const d = SHAPES[name];
  const clip = `sb-clip-${name}`;
  const paint = fill === undefined ? ICON_FILLS[name] : fill;
  const gap = 8;
  const start = GAP_AT[name];
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none">
      {paint && (
        <>
          <defs>
            <clipPath id={clip}>
              <path d="M0 0H24V14.5C17 11 8 11.5 0 16.5Z" />
            </clipPath>
          </defs>
          <path d={d} fill={paint} fillOpacity={fillOpacity} clipPath={`url(#${clip})`} />
        </>
      )}
      <path
        d={d}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={100}
        strokeDasharray={`${100 - gap} ${gap}`}
        strokeDashoffset={-start - gap}
      />
      {EXTRA[name] && <path d={EXTRA[name]} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}
