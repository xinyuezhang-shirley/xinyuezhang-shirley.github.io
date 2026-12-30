/**
 * In-memory site document index from embedded Ask Shirley knowledge.
 * Keyword hybrid first — embeddings / Vectorize are future work.
 */

import { knowledgeTopics } from "../../../../src/ask-shirley/knowledge";
import type { ProvenanceRef } from "./provenance";

export type SiteDocumentVisibility = "public" | "owner";

export type SiteDocument = {
  id: string;
  url: string;
  pageType: string;
  title: string;
  section: string;
  text: string;
  tags: string[];
  visibility: SiteDocumentVisibility;
  updatedAt: string | null;
  sourcePath: string;
};

export type DocumentSearchHit = {
  doc: SiteDocument;
  score: number;
  provenance: ProvenanceRef;
};

/** Future: replace keyword scoring with Vectorize / embedding hybrid retrieval. */
export const EMBEDDINGS_PLANNED = true;

const TOPIC_META: Record<
  string,
  { url: string; pageType: string; section: string; tags: string[] }
> = {
  echo: {
    url: "/projects/echo",
    pageType: "project",
    section: "projects",
    tags: ["project", "poetry"],
  },
  nommi: {
    url: "/projects/nommi",
    pageType: "project",
    section: "projects",
    tags: ["project", "social"],
  },
  muselab: {
    url: "/projects/muselab",
    pageType: "project",
    section: "projects",
    tags: ["project", "poetry", "ai"],
  },
  differ: {
    url: "/projects/differ",
    pageType: "research",
    section: "research",
    tags: ["research", "hci"],
  },
  ironclad: {
    url: "/work/ironclad",
    pageType: "project",
    section: "work",
    tags: ["project", "work"],
  },
  tesla: {
    url: "/work/tesla",
    pageType: "project",
    section: "work",
    tags: ["project", "data", "ml"],
  },
  research: {
    url: "/projects",
    pageType: "research",
    section: "research",
    tags: ["research"],
  },
  portfolio: {
    url: "/",
    pageType: "site",
    section: "portfolio",
    tags: ["portfolio", "site"],
  },
  about: { url: "/about", pageType: "about", section: "about", tags: ["about", "identity"] },
};

function scoreText(text: string, terms: string[]): number {
  const lower = text.toLowerCase();
  let s = 0;
  for (const t of terms) {
    if (!t) continue;
    if (lower.includes(t)) s += 2;
    for (const w of t.split(/\s+/)) {
      if (w.length > 2 && lower.includes(w)) s += 1;
    }
  }
  return s;
}

function topicToDocument(topic: (typeof knowledgeTopics)[number]): SiteDocument {
  const meta = TOPIC_META[topic.id] || {
    url: `/knowledge/${topic.id}`,
    pageType: "knowledge",
    section: "knowledge",
    tags: ["knowledge"],
  };
  return {
    id: topic.id,
    url: meta.url,
    pageType: meta.pageType,
    title: topic.title,
    section: meta.section,
    text: topic.markdown,
    tags: meta.tags,
    visibility: "public",
    updatedAt: null,
    sourcePath: `src/ask-shirley/knowledge/${topic.id}.md`,
  };
}

let cachedIndex: SiteDocument[] | null = null;

export function buildSiteDocumentIndex(): SiteDocument[] {
  if (cachedIndex) return cachedIndex;
  cachedIndex = knowledgeTopics.map(topicToDocument);
  return cachedIndex;
}

export function keywordSearchDocuments(
  query: string,
  limit = 4,
  opts?: { visibility?: SiteDocumentVisibility },
): DocumentSearchHit[] {
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2)
    .slice(0, 12);
  if (!terms.length) return [];

  const visibility = opts?.visibility;
  const docs = buildSiteDocumentIndex().filter((d) => !visibility || d.visibility === visibility);

  return docs
    .map((doc) => {
      const hay = `${doc.title}\n${doc.text}\n${doc.tags.join(" ")}`;
      const score = scoreText(hay, terms);
      return {
        doc,
        score,
        provenance: {
          sourceType: "site_document",
          sourceId: doc.id,
          url: doc.url,
          title: doc.title,
          section: doc.section,
          visibility: "public",
          score,
        } satisfies ProvenanceRef,
      };
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(Math.max(limit, 1), 8));
}

/** Test helper — reset cached index between tests if needed. */
export function resetSiteDocumentIndexCache(): void {
  cachedIndex = null;
}
