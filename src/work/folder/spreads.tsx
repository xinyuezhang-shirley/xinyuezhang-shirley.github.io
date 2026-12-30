import { Link } from "react-router-dom";
import { contract, documents, jobs, OPEN_QUESTION, QUERY, questions, type Job } from "./jobs";
import { IRONCLAD, TESLA } from "./marks";
import { at, isDark, LETTER, material, media } from "./materials";
import {
  Label,
  Lift,
  Loose,
  Marked,
  Piece,
  Printed,
  Sheet,
  Signature,
  Sticky,
  Tape,
} from "./parts";

/** Left page: company, role and months at the top, the work at the foot. */
export function LeftPage({ job }: { job: Job }) {
  const dark = isDark(job.left);
  return (
    <>
      <h2 className={`wf-company${dark ? " wf-company--light" : ""}`}>{job.company}</h2>
      <Label x={174} y={253} paper={dark ? "P" : "K"} turn={-1.6}>
        {job.role}
      </Label>
      {job.dates && (
        <Label x={202} y={287} paper="C" turn={0.8} small>
          {job.dates}
        </Label>
      )}
      {job.lead ? (
        <div className={`wf-work${dark ? " wf-work--light" : ""}`}>
          <p className="wf-lead">
            <Marked text={job.lead} />
          </p>
          {job.detail && <p className="wf-detail">{job.detail}</p>}
          {job.id === "pwc" && (
            <div className="wf-questions">
              {questions.map(({ ask }, index) => (
                <button
                  key={ask}
                  type="button"
                  data-ask={index}
                  aria-pressed={index === OPEN_QUESTION}
                >
                  {ask}
                </button>
              ))}
            </div>
          )}
          {job.link && <Link to={job.link.to}>{job.link.label}</Link>}
        </div>
      ) : (
        <div className="wf-tbd" style={at(330, 470, 190, 190, -5)}>
          <Sticky size={190}>
            <p className="wf-hand">TBD</p>
          </Sticky>
        </div>
      )}
    </>
  );
}

/** Ironclad, full time: a contract that is still blank, waiting in a clear sleeve. */
function BlankContract() {
  return (
    <>
      <Loose box={[806, 146, 480, 622, 1.2]} from={[0, -46]}>
        <Lift w={480} h={622} deep={0.6} />
        <Piece name="contract-P2" box={[0, 0, 480, 622]} />
        <p className="wf-title" style={{ left: 44, top: 60, fontSize: 40 }}>
          {jobs[0].role}
        </p>
        <Signature x={46} y={548}>
          Signed
        </Signature>
        <Piece name="seal-P" box={[306, 454, 132, 132, -8]} />
      </Loose>
      <Piece name="sleeve" box={[740, 102, 574, 720]} className="wf-sleeve" />
    </>
  );
}

function SignedContract() {
  return (
    <>
      <Loose box={[790, 200, ...LETTER, -6]} from={[50, -40]}>
        <Sheet paper="C" />
      </Loose>
      <Loose box={[796, 142, ...LETTER, 2.5]} from={[-40, 40]}>
        {/* The outer loop of the clip goes behind the sheet, the inner loop comes down in front. */}
        <Piece flat name="clip" box={[372, -26, 38, 136, 3]} />
        <Sheet paper="P">
          <Printed
            title="Services agreement"
            note="Sample contract between Party A and Party B"
            paragraphs={contract}
            size={13}
          />
          <Signature x={46} y={560}>
            Party A
          </Signature>
          <Signature x={200} y={560}>
            Party B
          </Signature>
        </Sheet>
        <svg className="wf-pen" aria-hidden="true" width="500" height="647">
          <path d="M36 313C28 290 156 284 272 286C388 288 458 297 452 316C446 335 298 339 186 336C76 333 30 326 44 302" />
          <path d="M448 320C468 348 464 396 426 422M426 422L432 404M426 422L445 421" />
        </svg>
        <p className="wf-hand wf-hand--note">check this one</p>
        <div className="wf-seal">
          <Piece name="seal-L" box={[-4, -4, 148, 148, -8]} />
          <svg width="140" height="140" viewBox="0 0 190 190" role="img" aria-label="Ironclad logo">
            <path transform="translate(39.2 39.2) scale(1.8)" fillRule="evenodd" d={IRONCLAD} />
          </svg>
        </div>
        <div className="wf-over" style={at(372, -26, 38, 136, 3)}>
          <Piece flat name="clip-in" box={[4, 29, 30, 107]} className="wf-clip-in" />
        </div>
      </Loose>
    </>
  );
}

const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const month = (date: string | null) =>
  date ? `${months[Number(date.slice(5)) - 1]} ${date.slice(0, 4)}` : "TBD";

/** VortexNet: the job list as a table that answers a query. animateObjects lays out the rows. */
function Ledger() {
  return (
    <>
      <div className="wf-ledger">
        <input
          className="wf-query wf-shadow"
          aria-label="SQL query"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          defaultValue={QUERY}
        />
        <div className="wf-columns" aria-hidden="true">
          <span>company</span>
          <span>title</span>
          <span>started</span>
          <span>ended</span>
        </div>
        <div className="wf-rows">
          {jobs.map((job, index) => (
            <div key={job.id} className="wf-row">
              <span className="wf-cell wf-cell--company">{job.company}</span>
              <span className="wf-cell">{job.role}</span>
              <span className="wf-cell">{month(job.started)}</span>
              <span className="wf-cell">{month(job.ended)}</span>
              {job.id === "vortexnet" && (
                <img className="wf-vortex" alt="VortexNet logo" src={media("vortex-mark")} />
              )}
              <img className="wf-strip wf-shadow" alt="" src={media(`row-${index + 1}`)} />
              <img className="wf-strip wf-strip--on wf-shadow" alt="" src={media("pulled")} />
            </div>
          ))}
        </div>
        <p className="wf-answer" role="status" />
      </div>
      <Tape box={[796, 146, 46, 22, -38]} />
      <Tape box={[1262, 146, 46, 22, 36]} />
    </>
  );
}

function Documents() {
  return (
    <>
      {[0, 2, 1].map((index) => {
        const { title, paper, angle, at: spot, paragraphs } = documents[index];
        return (
          <Loose key={title} box={[...spot, ...LETTER, angle]} from={[0, 0]} data-doc={index}>
            <Sheet paper={paper}>
              <Printed
                title={title}
                note="Sample document"
                paragraphs={paragraphs}
                size={14}
                marker="wf-cite"
              />
            </Sheet>
          </Loose>
        );
      })}
      <Loose box={[1112, 470, 190, 190, 4]} from={[40, 60]} data-doc="note">
        <Sticky size={190}>
          <img className="wf-pwc" alt="PwC logo" draggable={false} src={media("pwc-mark")} />
        </Sticky>
      </Loose>
      <Loose box={[828, 622, 318, 190, -3]} from={[0, -120]} data-doc="reply">
        <Lift w={318} h={190} deep={0.45} />
        <div className="wf-card" aria-live="polite">
          <p>{questions[OPEN_QUESTION].ask}</p>
          <p>{questions[OPEN_QUESTION].reply}</p>
        </div>
        <Tape box={[115, -17, 88, 30, -2]} />
      </Loose>
    </>
  );
}

/** Tesla: paper cut-outs. The disc turns, the caliper stops it. */
function Brake() {
  return (
    <>
      <i className="wf-disc-shadow" />
      <div className="wf-wheel">
        <i style={{ inset: -9, background: material("P", "center", "1200px auto") }} />
        <i className="wf-hub" style={{ background: material("K", "center", "900px auto") }} />
        <Piece flat name="disc" box={[0, 0, 548, 548]} />
        <svg width="548" height="548" viewBox="0 0 690 690" role="img" aria-label="Tesla logo">
          <path transform="translate(297 299) scale(4)" d={TESLA} fill="#ececea" />
        </svg>
      </div>
      <i className="wf-disc-light" />
      <div className="wf-caliper">
        <Piece name="caliper-cut" box={[0, 0, 294, 151, 58]} />
      </div>
    </>
  );
}

const right = {
  ironclad: BlankContract,
  "ironclad-intern": SignedContract,
  vortexnet: Ledger,
  pwc: Documents,
  tesla: Brake,
};
export function RightPage({ job }: { job: Job }) {
  const Content = right[job.id as keyof typeof right];
  return <Content />;
}
