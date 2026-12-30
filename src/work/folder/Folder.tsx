import { useLayoutEffect, useRef } from "react";
import { Nav } from "@/components/layout/Nav";
import { animateFolder } from "./animateFolder";
import { jobs } from "./jobs";
import { at, color, isDark, material, media } from "./materials";
import { Badge, Piece, Sheet } from "./parts";
import { LeftPage, RightPage } from "./spreads";

export const STRIPS = 20;
const tabs = ["C", "G", "M", "P", "G"] as const;
/** The badge has one line of titles; neighbours with the same title share it. */
const titles = jobs
  .map((job) => job.badge)
  .filter((title, index, all) => title.join() !== all[index - 1]?.join());

function Tab({ job, side, current }: { job: number; side: "left" | "right"; current?: boolean }) {
  const paper = current ? "L" : tabs[job];
  const width = current ? 80 : 66;
  return (
    <div
      className={`wf-tab wf-tab--${side} wf-shadow`}
      {...(!current && { "data-under": job })}
      style={{
        ...at(side === "right" ? 1304 : 136 - width, 126 + job * 134, width, 122),
        color: isDark(paper) ? "#fff" : "#000",
      }}
    >
      <div>
        <img alt="" src={media(`tab-${paper}`)} />
      </div>
      <button type="button" data-go={job}>
        {jobs[job].tab}
      </button>
    </div>
  );
}

function Page({ side, paper }: { side: "left" | "right"; paper: keyof typeof color }) {
  return (
    <div
      className={`wf-page wf-page--${side}${isDark(paper) ? " wf-page--dark" : ""}`}
      style={{ background: material(paper, `-${side === "left" ? 136 : 738}px 0`) }}
    >
      <i />
      <i />
      <i />
    </div>
  );
}

/** Pages waiting underneath, one edge showing for each. */
const Stack = ({ side }: { side: "left" | "right" }) => (
  <div className={`wf-stack wf-stack--${side}`}>
    {[4, 3, 2, 1].map((depth) => (
      <i
        key={depth}
        data-depth={depth}
        style={{
          ...at(
            (side === "left" ? 136 : 738) + (side === "left" ? -3 : 3) * depth,
            106 + 2 * depth,
          ),
          background: material((["P", "C", "P", "M"] as const)[depth % 4]),
        }}
      />
    ))}
  </div>
);

const Behind = () => (
  <div>
    <Piece name="folder-L" box={[560, 186, 1160, 1100, 9]} />
    <i className="wf-filed" style={{ ...at(560, 190, 840, 980, -4), background: material("P") }} />
    <i className="wf-filed" style={{ ...at(404, 262, 1120, 866, 3), background: material("G") }} />
    <div className="wf-over" style={at(360, 272, 1120, 866, 6.5)}>
      <i className="wf-filed" style={{ inset: 0, background: material("P") }} />
      <Piece name="clip" box={[560, -44, 53, 190, 3]} />
    </div>
    <div className="wf-over" style={at(420, 232, 1180, 920, 8)}>
      <Piece name="sleeve" box={[130, -130, 920, 1180, 90]} style={{ opacity: 0.5 }} />
    </div>
  </div>
);

const Front = ({ heading }: { heading?: boolean }) => {
  const Title = heading ? "h1" : "p";
  return (
    <>
      <Piece name="folder-C" box={[330, 300, 1200, 1100, 6]} />
      <div className="wf-over" style={at(330, 300, 1200, 1100, 6)}>
        <Title className="wf-work-title">
          W<em>ork</em>
        </Title>
        <p className="wf-inside">Ironclad, VortexNet, PwC, Tesla</p>
      </div>
    </>
  );
};

/** The closed folder. animateFolder turns it sideways; the phone version leaves it lying there. */
export const ClosedFolder = () => (
  <>
    <Behind />
    <Front heading />
  </>
);

/**
 * The desktop version: a folder on a desk that turns sideways, opens, and flips through the
 * jobs as you scroll. Everything is laid out on a 1440 x 900 stage that scales to the window.
 * This component renders once; animateFolder owns every style that moves.
 */
export function Folder({ start }: { start: string }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(
    () =>
      animateFolder(root.current!, {
        jobs,
        titles,
        start: jobs.findIndex((job) => job.id === start),
      }),
    [start],
  );
  return (
    <div className="wf-track" ref={root}>
      <div className="wf-view">
        <Nav theme="folder" />
        <div className="wf-stage">
          <div className="wf-desk" data-dx="-960" data-dy="120">
            <div className="wf-over" style={at(150, 214, 500, 647, -9)}>
              <Sheet paper="G" />
            </div>
            <Piece name="clip" box={[176, 300, 38, 136, -34]} />
          </div>
          <div className="wf-desk" data-dx="620" data-dy="160">
            <div className="wf-over" style={at(800, 206, 500, 647, 6)}>
              <Sheet paper="P" />
            </div>
            <Piece name="bclip" box={[1352, 744, 80, 92, 24]} />
          </div>

          <div className="wf-closed">
            <div className="wf-cover">
              <ClosedFolder />
              <button type="button" className="wf-open" data-go="0" aria-label="Open the folder" />
            </div>
          </div>

          <div className="wf-world">
            <div className="wf-cover wf-cover--back" aria-hidden="true">
              <Behind />
            </div>
            <div className="wf-board wf-board--right" />
            <div className="wf-board wf-board--left" />
            <div className="wf-tabs">
              {jobs.map((job, index) => (
                <div key={job.id}>
                  <Tab job={index} side="left" />
                  <Tab job={index} side="right" />
                </div>
              ))}
            </div>
            <Stack side="right" />
            <Stack side="left" />
            <div className="wf-rings">
              <div>
                <img alt="" src={media("spine")} />
              </div>
              {[150, 461, 772].map((y) => (
                <span key={y} style={{ top: y }}>
                  <Piece flat name="ring" box={[0, -11, 86, 22]} />
                </span>
              ))}
            </div>
            <i className="wf-cast wf-cast--right" />
            <i className="wf-cast wf-cast--left" />
            <div className="wf-half wf-half--right" data-right="cover" aria-hidden="true">
              <div>
                <div className="wf-cover">
                  <Front />
                </div>
              </div>
            </div>
            {jobs.map((job, index) => (
              <div key={job.id}>
                <section className="wf-half wf-half--left" data-left={index}>
                  <div>
                    {index > 0 && <Tab job={index - 1} side="left" />}
                    <Page side="left" paper={job.left} />
                    <LeftPage job={job} />
                  </div>
                </section>
                <div className="wf-half wf-half--right" data-right={index}>
                  <div>
                    <Tab job={index} side="right" current />
                    <Page side="right" paper={job.right} />
                    <RightPage job={job} />
                  </div>
                </div>
              </div>
            ))}
            <div className="wf-turn" aria-hidden="true">
              <Strips left={STRIPS} />
            </div>
          </div>

          <i className="wf-light" />
          <svg className="wf-lanyard" aria-hidden="true" width="1440" height="900">
            <defs>
              <pattern id="wf-weave" patternUnits="userSpaceOnUse" width="24" height="330">
                <image
                  href={media("strap")}
                  x="-3"
                  width="30"
                  height="330"
                  preserveAspectRatio="none"
                />
              </pattern>
            </defs>
            <path stroke="rgb(0 0 0 / 0.3)" transform="translate(3 5)" />
            <path stroke="url(#wf-weave)" />
          </svg>
          <Badge titles={titles} />
          <div className="wf-buttons">
            <button type="button" data-step="-1" aria-label="Previous job">
              <svg viewBox="0 0 60 60" aria-hidden="true">
                <path d="M34 18L20 30L34 42" />
              </svg>
            </button>
            <button type="button" data-step="1" aria-label="Next job">
              <svg viewBox="0 0 60 60" aria-hidden="true">
                <path d="M26 18L40 30L26 42" />
              </svg>
            </button>
          </div>
        </div>
        <p className="sr-only" role="status" data-announce />
      </div>
    </div>
  );
}

/** A turning page is upright strips hinged edge to edge, so it can bend. */
function Strips({ left }: { left: number }) {
  if (!left) return null;
  const width = 720 / STRIPS;
  const index = STRIPS - left;
  return (
    <div className="wf-strip3d" style={{ left: index ? width : 0, width }}>
      <i style={{ width: width + 0.7, backgroundPosition: `${-index * width}px 0` }} />
      <i
        style={{ width: width + 0.7, backgroundPosition: `${-(720 - (index + 1) * width)}px 0` }}
      />
      <Strips left={left - 1} />
    </div>
  );
}
