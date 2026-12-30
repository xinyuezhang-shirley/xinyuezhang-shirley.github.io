import type { CSSProperties, ReactNode } from "react";
import type { Paper } from "./jobs";
import { at, isDark, LETTER, material, media, sheet } from "./materials";

export function Piece({
  name,
  box,
  flat,
  className = "",
  style,
}: {
  name: string;
  box: [number, number, number, number, number?];
  /** No shadow of its own. */
  flat?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <img
      alt=""
      draggable={false}
      src={media(name)}
      className={`wf-piece${flat ? "" : " wf-shadow"} ${className}`}
      style={{ ...at(...box), ...style }}
    />
  );
}

/** The shadow under a sheet that is not quite flat: thin at the top, deep where corners lift. */
export function Lift({ w, h, deep = 1 }: { w: number; h: number; deep?: number }) {
  return (
    <>
      <i
        style={{
          left: w * 0.05,
          bottom: 9 * deep,
          width: w * 0.5,
          height: h * 0.3,
          boxShadow: `0 ${15 * deep}px ${13 * deep}px rgb(0 0 0 / 0.5)`,
          transform: "rotate(-2.4deg)",
        }}
      />
      <i
        style={{
          right: w * 0.025,
          bottom: 11 * deep,
          width: w * 0.55,
          height: h * 0.4,
          boxShadow: `${5 * deep}px ${17 * deep}px ${15 * deep}px rgb(0 0 0 / 0.62)`,
          transform: "rotate(2.6deg)",
        }}
      />
    </>
  );
}

/** A letter-size sheet with its lifted corners and the light rolling over it. */
export function Sheet({ paper, children }: { paper: Paper; children?: ReactNode }) {
  return (
    <>
      <Lift w={LETTER[0]} h={LETTER[1]} />
      <Piece name={sheet[paper]!} box={[0, 0, ...LETTER]} />
      {children}
      <i className={`wf-sheen${isDark(paper) || paper === "M" ? " wf-sheen--dark" : ""}`} />
    </>
  );
}

/** Something that can be nudged and springs back. `from` is where it starts before scattering. */
export function Loose({
  box: [x, y, w, h, turn],
  from: [sx, sy],
  children,
  ...data
}: {
  box: [number, number, number, number, number];
  from: [number, number];
  children: ReactNode;
  "data-doc"?: number | string;
}) {
  return (
    <div
      className="wf-loose"
      data-rot={turn}
      data-sx={sx}
      data-sy={sy}
      style={at(x, y, w, h, turn)}
      {...data}
    >
      {children}
    </div>
  );
}

/** Lime marker over the words in [brackets]. */
export function Marked({ text, className = "wf-mark" }: { text: string; className?: string }) {
  return (
    <>
      {text.split(/\[(.+?)\]/).map((part, index) =>
        index % 2 ? (
          <mark key={index} className={className}>
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function Printed({
  title,
  note,
  paragraphs,
  size,
  marker,
}: {
  title: string;
  note: string;
  paragraphs: [string, string][];
  size: number;
  marker?: string;
}) {
  return (
    <div className="wf-printed">
      <p className="wf-title">{title}</p>
      <p className="wf-note">{note}</p>
      <div style={{ fontSize: size }}>
        {paragraphs.map(([name, text]) => (
          <p key={name}>
            <b>{name}.</b> <Marked text={text} className={marker} />
          </p>
        ))}
      </div>
    </div>
  );
}

export const Signature = ({ x, y, children }: { x: number; y: number; children: ReactNode }) => (
  <p className="wf-signature" style={at(x, y)}>
    {children}
  </p>
);

export function Tape({ box }: { box: [number, number, number, number, number] }) {
  return <Piece flat name="tape" box={box} className="wf-tape" />;
}

export function Sticky({ size, children }: { size: number; children: ReactNode }) {
  return (
    <>
      <Lift w={size} h={size} deep={0.7} />
      <div className="wf-sticky" />
      {children}
    </>
  );
}

export function Label({
  x,
  y,
  paper,
  turn,
  small,
  children,
}: {
  x: number;
  y: number;
  paper: Paper;
  turn: number;
  small?: boolean;
  children: ReactNode;
}) {
  return (
    <p
      className={`wf-label${small ? " wf-label--small" : ""}`}
      style={{
        left: x,
        top: y,
        transform: `rotate(${turn}deg)`,
        background: material(paper, `-${(x * 7) % 400}px -${(y * 5) % 300}px`, "1200px auto"),
        color: isDark(paper) ? "#fff" : "#000",
      }}
    >
      {children}
    </p>
  );
}

/** Lanyard clip, plastic holder, card and the slot where the job title slides. */
export function Badge({
  titles,
  className,
  style,
}: {
  titles: [string, string][];
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      aria-hidden="true"
      className={`wf-badge ${className ?? ""}`}
      style={style}
      width="210"
      height="306"
      viewBox="0 0 210 306"
    >
      <clipPath id="wf-card">
        <path d="M1 230H209V290Q209 305 194 305H16Q1 305 1 290Z" />
      </clipPath>
      <clipPath id="wf-slot">
        <rect x="3" y="230" width="204" height="72" />
      </clipPath>
      <g className="wf-badge__card">
        <image href={media("card")} width="210" height="306" preserveAspectRatio="none" />
      </g>
      <image href={media("badge")} x="24" y="44" width="162" height="152" />
      <text x="24" y="219" fontSize="20">
        Shirley Zhang
      </text>
      <g clipPath="url(#wf-card)">
        <image href={media("s-K2")} y="226" width="210" height="140" preserveAspectRatio="none" />
      </g>
      <g clipPath="url(#wf-slot)">
        <g className="wf-titles">
          {titles.map((lines, row) =>
            lines.map((line, index) => (
              <text
                key={line + row}
                x="24"
                y={260 + row * 76 + index * 22}
                fill="#fff"
                fontSize="18"
              >
                {line}
              </text>
            )),
          )}
        </g>
      </g>
      <image
        href={media("holder")}
        x="-9"
        y="-10"
        width="228"
        height="327"
        preserveAspectRatio="none"
      />
      <image
        href={media("lclip")}
        x="78"
        y="-76"
        width="54"
        height="100"
        preserveAspectRatio="none"
      />
    </svg>
  );
}
