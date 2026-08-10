/**
 * Provenance references for retrieved content — cite sources, not vibes.
 */

export type ProvenanceVisibility = "public" | "private" | "owner";

export type ProvenanceRef = {
  sourceType: string;
  sourceId: string;
  url?: string;
  title?: string;
  section?: string;
  visibility: ProvenanceVisibility;
  score?: number;
};
