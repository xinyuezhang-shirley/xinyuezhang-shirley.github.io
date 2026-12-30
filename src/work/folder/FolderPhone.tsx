import { useLayoutEffect, useRef } from "react";
import { Nav } from "@/components/layout/Nav";
import { ClosedFolder } from "./Folder";
import { animatePhone } from "./animatePhone";
import { jobs } from "./jobs";
import { isDark, material, media } from "./materials";
import { Badge, Piece } from "./parts";
import { LeftPage, RightPage } from "./spreads";

/**
 * Narrow screens: the same folder held upright. Each job is an open binder bound across the
 * middle, with the words above the rings and the thing you can touch below.
 */
export function FolderPhone({ start }: { start: string }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => animatePhone(root.current!, jobs, start), [start]);
  return (
    <div className="wf-phone" ref={root}>
      <Nav theme="folder" />
      <div className="wf-lying">
        <div>
          <ClosedFolder />
        </div>
        <Piece name="loose-lanyard" box={[-196, 94, 296, 61, -14]} />
        <Badge titles={[jobs[0].badge]} />
      </div>
      {jobs.map((job, index) => (
        <section key={job.id} id={`job-${job.id}`} className="wf-binder">
          <span className="wf-tab wf-tab--right wf-shadow" aria-hidden="true">
            <span>
              <img alt="" src={media("tab-L")} />
            </span>
            <b>{job.tab}</b>
          </span>
          <div
            className={`wf-sheet wf-sheet--words${isDark(job.left) ? " wf-sheet--dark" : ""}`}
            style={{ background: material(job.left, "0 0", "900px auto") }}
          >
            <LeftPage job={job} />
          </div>
          <div className="wf-bind" aria-hidden="true">
            {[0, 1, 2].map((ring) => (
              <img key={ring} alt="" src={media("ring")} />
            ))}
          </div>
          <div
            className={`wf-sheet wf-sheet--things${isDark(job.right) ? " wf-sheet--dark" : ""}`}
            style={{ background: material(job.right, "0 0", "900px auto") }}
            data-right={index}
          >
            <div>
              <RightPage job={job} />
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
