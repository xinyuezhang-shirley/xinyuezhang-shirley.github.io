/**
 * Knowledge domain permissions — enforced server-side, not by prompt trust.
 */

import type { OwnerRole } from "../lib/auth";

export type KnowledgeDomain =
  | "PUBLIC_SITE"
  | "OWNER_PRIVATE"
  | "VISITOR_SESSION"
  | "VISITOR_PUBLIC"
  | "ANALYTICS";

const DOMAIN_ACCESS: Record<KnowledgeDomain, OwnerRole[]> = {
  PUBLIC_SITE: ["public", "owner"],
  VISITOR_PUBLIC: ["public", "owner"],
  VISITOR_SESSION: ["public", "owner"],
  OWNER_PRIVATE: ["owner"],
  ANALYTICS: ["owner"],
};

export function canAccessDomain(role: OwnerRole, domain: KnowledgeDomain): boolean {
  return DOMAIN_ACCESS[domain]?.includes(role) ?? false;
}
