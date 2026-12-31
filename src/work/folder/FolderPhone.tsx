import { useLayoutEffect, useRef } from "react";
import { Nav } from "@/components/layout/Nav";
import { ClosedFolder } from "./Folder";
import { animatePhone } from "./animatePhone";
import { jobs } from "./jobs";
import { material, media } from "./materials";
import { Badge, Piece } from "./parts";
import { LeftPage, RightPage } from "./spreads";

export function FolderPhone({ start }: { start: string }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => animatePhone(root.current!, jobs, start), [start]);
  return (
    <div className="wf-phone" ref={root}>
      <Nav theme="folder" />
      <div className="wf-lying">
        <div className="wf-phone-cover">
          <ClosedFolder />
        </div>
        <div className="wf-swing">
          <Piece name="strap" box={[94, 0, 22, 126]} />
          <Badge titles={[jobs[0].badge]} />
        </div>
        <Piece name="bclip" box={[0, 0, 32, 37]} className="wf-anchor" />
      </div>
      <div className="wf-notebook">
        <div className="wf-phone-view">
          <div className="wf-binder">
            {jobs.map((job, index) => (
              <section key={job.id} id={`job-${job.id}`} className="wf-spread">
                <div
                  className="wf-sheet wf-sheet--words"
                  style={{ background: material(job.left, "0 0", "900px auto") }}
                >
                  <LeftPage job={job} />
                </div>
                <div
                  className="wf-sheet wf-sheet--things"
                  style={{ background: material(job.right, "0 0", "900px auto") }}
                  data-right={index}
                >
                  <div>
                    <RightPage job={job} />
                  </div>
                </div>
              </section>
            ))}
            <div className="wf-bind" aria-hidden="true">
              {[0, 1, 2].map((ring) => (
                <img key={ring} alt="" src={media("ring")} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
