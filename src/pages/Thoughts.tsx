import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useOwnerSession } from "@/hooks/useOwnerSession";
import {
  createOwnerThought,
  fetchPublicThoughts,
  listOwnerThoughts,
  listOwnerVisitorThoughts,
  markThoughtEncountered,
  moderateVisitorThought,
  patchOwnerThought,
  reportThoughtEncounter,
  submitVisitorThought,
  thoughtVisibilityAction,
  type DeskAudienceFilter,
  type OwnerThought,
  type PublicThought,
  type VisitorThoughtQueueItem,
} from "@/lib/archiveApi";
import { trackEvent } from "@/lib/analytics";
import "@/work/archive/thoughts-archive.css";

const DESK_AUDIENCE: DeskAudienceFilter[] = ["all", "shirley", "visitors"];

const DESK_SLOTS = [
  { left: "6%", top: "12%", rotate: -3.5, variant: "plain" },
  { left: "38%", top: "8%", rotate: 2.2, variant: "typed" },
  { left: "68%", top: "18%", rotate: -1.5, variant: "plain" },
  { left: "18%", top: "48%", rotate: 4, variant: "plain" },
  { left: "52%", top: "42%", rotate: -2.8, variant: "typed" },
  { left: "74%", top: "55%", rotate: 1.8, variant: "plain" },
  { left: "8%", top: "72%", rotate: -4, variant: "typed" },
] as const;

const FILTERS = [
  "all",
  "private",
  "passing",
  "public",
  "permanent",
  "dormant",
  "archived",
] as const;

function previewText(text: string, max = 140) {
  const t = text.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max).trim()}…`;
}

export default function Thoughts() {
  const { ownerMode } = useOwnerSession();
  const reduceMotion = useReducedMotion();
  const [scraps, setScraps] = useState<PublicThought[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<PublicThought | null>(null);
  const [exiting, setExiting] = useState(false);
  const [deskAudience, setDeskAudience] = useState<DeskAudienceFilter>("all");

  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [sourceFilter, setSourceFilter] = useState<
    "all" | "siri" | "website" | "chat" | "import"
  >("all");
  const [ownerItems, setOwnerItems] = useState<OwnerThought[]>([]);
  const [visitorQueue, setVisitorQueue] = useState<VisitorThoughtQueueItem[]>([]);
  const [compose, setCompose] = useState("");
  const [composeVis, setComposeVis] = useState("private");
  const [search, setSearch] = useState("");
  const [advancedId, setAdvancedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [busy, setBusy] = useState(false);
  const [ownerError, setOwnerError] = useState<string | null>(null);
  const [visitorDraft, setVisitorDraft] = useState("");
  const [visitorName, setVisitorName] = useState("");
  const [visitorMsg, setVisitorMsg] = useState<string | null>(null);
  const [visitorBusy, setVisitorBusy] = useState(false);

  const loadPublic = useCallback(async () => {
    setLoading(true);
    const limit = window.matchMedia("(max-width: 720px)").matches ? 4 : 8;
    const items = await fetchPublicThoughts({
      limit,
      filter: deskAudience,
    });
    setScraps(items);
    setLoading(false);
  }, [deskAudience]);

  const loadOwner = useCallback(async () => {
    if (!ownerMode) return;
    try {
      const { items } = await listOwnerThoughts({
        visibility: filter,
        q: search || undefined,
      });
      const filtered =
        sourceFilter === "all"
          ? items
          : items.filter((t) => (t.intake_source || "website") === sourceFilter);
      setOwnerItems(filtered);
      const queue = await listOwnerVisitorThoughts("pending");
      setVisitorQueue(queue.items || []);
      setOwnerError(null);
    } catch (err) {
      setOwnerItems([]);
      const code = err instanceof Error ? err.message : "";
      if (code === "unauthorized") {
        setOwnerError("Owner session expired — sign in again via Ask Shirley.");
      } else if (code === "no_endpoint") {
        setOwnerError("Thoughts API endpoint is not configured.");
      } else {
        setOwnerError("Couldn’t load owner archive.");
      }
    }
  }, [ownerMode, filter, search, sourceFilter]);

  const submitVisitor = useCallback(async () => {
    const content = visitorDraft.trim();
    if (content.length < 20 || visitorBusy) return;
    setVisitorBusy(true);
    setVisitorMsg(null);
    try {
      await submitVisitorThought({
        content,
        displayName: visitorName.trim() || undefined,
      });
      setVisitorDraft("");
      setVisitorMsg("Left on the table for review — thank you.");
      trackEvent("visitor_thought_submitted", { ok: true });
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      if (code === "rate_limit") setVisitorMsg("Slow down — try again later.");
      else if (code === "too_short") setVisitorMsg("A little longer, please (20+ characters).");
      else if (code === "too_long") setVisitorMsg("A bit shorter, please.");
      else setVisitorMsg("Couldn’t leave that thought — try again.");
    } finally {
      setVisitorBusy(false);
    }
  }, [visitorDraft, visitorName, visitorBusy]);

  const submitCompose = useCallback(async () => {
    const text = compose.trim();
    if (!text || busy) return;
    setBusy(true);
    setOwnerError(null);
    try {
      await createOwnerThought({
        text,
        visibility: composeVis,
      });
      setCompose("");
      await loadOwner();
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      if (code === "unauthorized") {
        setOwnerError("Owner session expired — sign in again via Ask Shirley, then retry.");
      } else if (code === "rate_limit") {
        setOwnerError("Slow down — too many thoughts just now.");
      } else if (code === "no_endpoint") {
        setOwnerError("Thoughts API endpoint is not configured.");
      } else {
        setOwnerError("Couldn’t add thought — check connection and try again.");
      }
    } finally {
      setBusy(false);
    }
  }, [compose, composeVis, busy, loadOwner]);

  useEffect(() => {
    void loadPublic();
  }, [loadPublic]);

  useEffect(() => {
    void loadOwner();
  }, [loadOwner]);

  const closeAndEncounter = useCallback(async () => {
    if (!open || exiting) return;
    setExiting(true);
    const id = open.id;
    if (open.author_kind !== "visitor") {
      markThoughtEncountered(id);
      void reportThoughtEncounter(id);
    }
    const delay = reduceMotion ? 180 : 520;
    window.setTimeout(() => {
      setScraps((prev) => prev.filter((s) => s.id !== id));
      setOpen(null);
      setExiting(false);
      // Soft refill if desk empties
      void fetchPublicThoughts({ limit: 2, filter: deskAudience }).then((more) => {
        setScraps((prev) => {
          const ids = new Set(prev.map((p) => p.id));
          const add = more.filter((m) => !ids.has(m.id));
          return [...prev, ...add].slice(0, 8);
        });
      });
    }, delay);
  }, [open, exiting, reduceMotion, deskAudience]);

  const placed = useMemo(
    () =>
      scraps.map((scrap, i) => ({
        scrap,
        slot: DESK_SLOTS[i % DESK_SLOTS.length]!,
      })),
    [scraps],
  );

  return (
    <div className="thoughts-archive">
      <div className="thoughts-inner">
        <p className="thoughts-eyebrow">
          <Link to="/thoughts" className="thoughts-crumb">
            Thoughts
          </Link>
          <span aria-hidden="true"> · </span>
          Temporary
        </p>
        <h1 className="thoughts-title">A few scraps on the desk</h1>
        <p className="thoughts-lede">
          Not a feed. Encounter what surfaces — opening a Shirley note may take it
          from this visit&apos;s table. Visitor papers stay until you set them aside.
        </p>

        <div className="thoughts-desk-filters" role="tablist" aria-label="Desk filter">
          {DESK_AUDIENCE.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={deskAudience === f}
              className={`thoughts-owner__filter${deskAudience === f ? " is-active" : ""}`}
              onClick={() => setDeskAudience(f)}
            >
              {f === "all" ? "All" : f === "shirley" ? "Shirley" : "Visitors"}
            </button>
          ))}
        </div>

        <form
          className="thoughts-visitor-compose"
          data-testid="visitor-thought-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submitVisitor();
          }}
        >
          <p className="thoughts-eyebrow">Leave a thought</p>
          <p className="thoughts-visitor-compose__hint">
            A slip of paper in the foyer — not a comment thread. Held for review;
            wording stays yours if approved.
          </p>
          <textarea
            value={visitorDraft}
            onChange={(e) => setVisitorDraft(e.target.value)}
            placeholder="Something you want to leave behind…"
            aria-label="Visitor thought"
            maxLength={2000}
          />
          <div className="thoughts-owner__compose-row">
            <input
              type="text"
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              placeholder="Optional name"
              aria-label="Optional display name"
              maxLength={40}
              className="thoughts-visitor-compose__name"
            />
            <button
              type="submit"
              className="thoughts-owner__add"
              disabled={visitorBusy || visitorDraft.trim().length < 20}
            >
              {visitorBusy ? "Leaving…" : "Leave thought"}
            </button>
          </div>
          {visitorMsg && (
            <p className="thoughts-owner__error" role="status">
              {visitorMsg}
            </p>
          )}
        </form>

        <div
          className={`thoughts-desk${
            !loading && scraps.length === 0 ? " thoughts-desk--empty" : ""
          }`}
          aria-label="Thought desk"
          data-testid="thoughts-desk"
        >
          {loading && (
            <p className="thoughts-desk--empty" style={{ position: "static" }}>
              Settling…
            </p>
          )}
          {!loading && scraps.length === 0 && (
            <p>Nothing on the desk right now. Return later.</p>
          )}
          {placed.map(({ scrap, slot }, i) => (
            <motion.button
              key={scrap.id}
              type="button"
              className={`thought-scrap${
                scrap.type === "question" ? " thought-scrap--question" : ""
              }${slot.variant === "typed" ? " thought-scrap--typed" : ""}${
                scrap.author_kind === "visitor" ? " thought-scrap--visitor" : ""
              }`}
              style={{
                left: slot.left,
                top: slot.top,
                transform: `rotate(${slot.rotate}deg)`,
              }}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.35 }}
              onClick={() => {
                trackEvent("thought_opened", {
                  thoughtId: scrap.id,
                  category: scrap.author_kind || scrap.type,
                  label: scrap.visibility,
                });
                setOpen(scrap);
              }}
              aria-label={`Open thought: ${previewText(scrap.text, 60)}`}
            >
              <p className="thought-scrap__meta">
                {scrap.author_kind === "visitor"
                  ? `visitor${scrap.display_name ? ` · ${scrap.display_name}` : ""}`
                  : `${scrap.type} · ${scrap.visibility}`}
              </p>
              <p className="thought-scrap__text">{previewText(scrap.text)}</p>
            </motion.button>
          ))}
        </div>

        <AnimatePresence>
          {open && (
            <div className="thought-reader" role="dialog" aria-modal="true">
              <button
                type="button"
                className="thought-reader__backdrop"
                aria-label="Close thought"
                onClick={() => void closeAndEncounter()}
              />
              <motion.div
                className="thought-reader__sheet"
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 40, scale: 0.96, rotate: -1 }
                }
                animate={
                  exiting
                    ? reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 80, x: 40, rotate: 6, scale: 0.92 }
                    : { opacity: 1, y: 0, scale: 1, rotate: 0 }
                }
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0.15 : 0.45 }}
              >
                <p className="thought-scrap__meta">
                  {open.author_kind === "visitor"
                    ? `visitor paper${open.display_name ? ` · ${open.display_name}` : ""}`
                    : `${open.type} · ${open.visibility}`}
                </p>
                {open.title ? <h2>{open.title}</h2> : null}
                <p>{open.text}</p>
                <button
                  type="button"
                  className="thought-reader__close"
                  onClick={() => void closeAndEncounter()}
                >
                  Set aside
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {ownerMode && (
          <section className="thoughts-owner" aria-label="Owner thought archive">
            <p className="thoughts-eyebrow">Owner archive</p>
            <h2 className="thoughts-title" style={{ fontSize: "1.75rem" }}>
              All thoughts
            </h2>

            {visitorQueue.length > 0 && (
              <div className="thoughts-moderation" data-testid="visitor-moderation-queue">
                <p className="thoughts-eyebrow">Visitor papers awaiting review</p>
                <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                  {visitorQueue.map((v) => (
                    <li key={v.id} className="thought-row">
                      <p className="thought-row__meta">
                        pending · {v.display_name || "anonymous"} ·{" "}
                        {new Date(v.created_at).toLocaleString()}
                      </p>
                      <p className="thought-row__text">{v.content}</p>
                      <div className="thought-row__actions">
                        <button
                          type="button"
                          onClick={() => {
                            void moderateVisitorThought(v.id, "approve")
                              .then(loadOwner)
                              .then(loadPublic)
                              .catch(() => setOwnerError("Couldn’t approve."));
                          }}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void moderateVisitorThought(v.id, "reject")
                              .then(loadOwner)
                              .catch(() => setOwnerError("Couldn’t reject."));
                          }}
                        >
                          Reject
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <form
              className="thoughts-owner__compose"
              onSubmit={(e) => {
                e.preventDefault();
                void submitCompose();
              }}
            >
              <textarea
                value={compose}
                onChange={(e) => setCompose(e.target.value)}
                placeholder="Capture a thought…"
                aria-label="New thought"
                enterKeyHint="done"
              />
              <div className="thoughts-owner__compose-row">
                <select
                  value={composeVis}
                  onChange={(e) => setComposeVis(e.target.value)}
                  aria-label="Visibility"
                >
                  {FILTERS.filter((f) => f !== "all").map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="thoughts-owner__add"
                  disabled={busy || !compose.trim()}
                  onClick={() => void submitCompose()}
                >
                  {busy ? "Adding…" : "Add thought"}
                </button>
              </div>
              <input
                type="search"
                className="thoughts-owner__search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search…"
                aria-label="Search thoughts"
              />
              {ownerError && (
                <p className="thoughts-owner__error" role="alert">
                  {ownerError}
                </p>
              )}
            </form>

            <div className="thoughts-owner__filters" role="tablist">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={filter === f}
                  className={`thoughts-owner__filter${filter === f ? " is-active" : ""}`}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="thoughts-owner__filters" aria-label="Source filter">
              {(["all", "siri", "website", "chat", "import"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`thoughts-owner__filter${sourceFilter === s ? " is-active" : ""}`}
                  onClick={() => setSourceFilter(s)}
                >
                  {s === "all" ? "any source" : s}
                </button>
              ))}
            </div>

            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {ownerItems.map((t) => (
                <li key={t.id} className="thought-row">
                  <p className="thought-row__meta">
                    {t.visibility} · {t.type} · {t.intake_source || "website"} ·{" "}
                    {new Date(t.created_at).toLocaleString()} · encounters{" "}
                    {t.public_encounter_count ?? 0}
                    {t.tags?.length ? ` · ${t.tags.join(", ")}` : ""}
                  </p>
                  {editingId === t.id ? (
                    <div className="thoughts-owner__compose">
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        aria-label="Edit thought"
                      />
                      <div className="thoughts-owner__compose-row">
                        <button
                          type="button"
                          disabled={busy || !editText.trim()}
                          onClick={() => {
                            setBusy(true);
                            void patchOwnerThought(t.id, { text: editText.trim() })
                              .then(() => {
                                setEditingId(null);
                                return loadOwner();
                              })
                              .catch(() =>
                                setOwnerError("Couldn’t save edit."),
                              )
                              .finally(() => setBusy(false));
                          }}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditText("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="thought-row__text">
                      {t.display_text || t.text}
                    </p>
                  )}
                  <div className="thought-row__actions">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(t.id);
                        setEditText(t.display_text || t.text);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const text = t.display_text || t.text;
                        void navigator.clipboard?.writeText(text).catch(() => {
                          setOwnerError("Couldn’t copy to clipboard.");
                        });
                      }}
                    >
                      Copy
                    </button>
                    {(
                      [
                        "private",
                        "passing",
                        "publish",
                        "permanent",
                        "dormant",
                        "archive",
                        "resurface",
                      ] as const
                    ).map((action) => (
                      <button
                        key={action}
                        type="button"
                        onClick={() => {
                          void thoughtVisibilityAction(t.id, action)
                            .then(loadOwner)
                            .catch(() =>
                              setOwnerError(`Couldn’t set ${action}.`),
                            );
                        }}
                      >
                        {action === "publish" ? "public" : action}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setAdvancedId((id) => (id === t.id ? null : t.id))
                      }
                    >
                      Behavior
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm("Delete this thought permanently?")) {
                          void thoughtVisibilityAction(t.id, "delete", {
                            confirm: true,
                          })
                            .then(loadOwner)
                            .catch(() =>
                              setOwnerError("Couldn’t delete thought."),
                            );
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                  {advancedId === t.id && (
                    <div className="thought-row__advanced">
                      <label>
                        Per-visitor once
                        <input
                          type="checkbox"
                          defaultChecked={t.per_visitor_once === 1}
                          onChange={(e) => {
                            void patchOwnerThought(t.id, {
                              perVisitorOnce: e.target.checked,
                            }).then(loadOwner);
                          }}
                        />
                      </label>
                      <label>
                        Max encounters
                        <input
                          type="number"
                          defaultValue={t.max_public_encounters ?? ""}
                          onBlur={(e) => {
                            const v = e.target.value;
                            void patchOwnerThought(t.id, {
                              maxPublicEncounters: v === "" ? null : Number(v),
                            }).then(loadOwner);
                          }}
                        />
                      </label>
                      <label>
                        Resurface after days
                        <input
                          type="number"
                          defaultValue={t.resurface_after_days ?? ""}
                          onBlur={(e) => {
                            const v = e.target.value;
                            void patchOwnerThought(t.id, {
                              resurfaceAfterDays: v === "" ? null : Number(v),
                            }).then(loadOwner);
                          }}
                        />
                      </label>
                      <label>
                        Weight
                        <input
                          type="number"
                          step="0.1"
                          defaultValue={t.manual_weight ?? 0}
                          onBlur={(e) => {
                            void patchOwnerThought(t.id, {
                              manualWeight: Number(e.target.value),
                            }).then(loadOwner);
                          }}
                        />
                      </label>
                      <label>
                        Tags (comma)
                        <input
                          type="text"
                          style={{ width: "12rem" }}
                          defaultValue={(t.tags || []).join(", ")}
                          onBlur={(e) => {
                            const tags = e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean);
                            void patchOwnerThought(t.id, { tags }).then(loadOwner);
                          }}
                        />
                      </label>
                    </div>
                  )}
                </li>
              ))}
              {ownerItems.length === 0 && (
                <li className="thought-row__meta">No thoughts in this filter.</li>
              )}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
