/**
 * Owner-only connector routes — read-only, MCP-ready surface.
 * Public callers receive 401 (session required).
 */

import { resolveIdentity } from "../lib/auth";
import { listConnectors, getConnector, type ConnectorEnv } from "./registry";
import { searchConnectorDocuments } from "./documents";

export type ConnectorRoutesEnv = ConnectorEnv & {
  DB: D1Database;
  ALLOWED_ORIGIN: string;
};

type JsonFn = (
  body: unknown,
  status: number,
  origin: string | null,
  allowed: string,
  extraHeaders?: HeadersInit,
) => Response;

async function requireOwner(
  env: ConnectorRoutesEnv,
  request: Request,
  json: JsonFn,
): Promise<true | Response> {
  const origin = request.headers.get("Origin");
  const allowed = env.ALLOWED_ORIGIN;
  const identity = await resolveIdentity(env, request);
  if (identity.role !== "owner" || !identity.userId) {
    return json(
      { error: "Owner session required.", code: "unauthorized" },
      401,
      origin,
      allowed,
      { "Cache-Control": "no-store" },
    );
  }
  return true;
}

export async function handleConnectorRoutes(
  request: Request,
  env: ConnectorRoutesEnv,
  json: JsonFn,
  pathname: string,
): Promise<Response | null> {
  if (!pathname.startsWith("/api/owner/connectors")) return null;

  const origin = request.headers.get("Origin");
  const allowed = env.ALLOWED_ORIGIN;

  const gate = await requireOwner(env, request, json);
  if (gate !== true) return gate;

  if (pathname === "/api/owner/connectors" && request.method === "GET") {
    const connectors = listConnectors(env).map(({ name, sourceType, permissions, allowedPaths, ownerOnly, enabled }) => ({
      name,
      sourceType,
      permissions,
      allowedPaths,
      ownerOnly,
      enabled,
    }));
    return json({ connectors }, 200, origin, allowed, { "Cache-Control": "no-store" });
  }

  const docMatch = pathname.match(/^\/api\/owner\/connectors\/([^/]+)\/documents$/);
  if (docMatch && request.method === "GET") {
    const name = decodeURIComponent(docMatch[1]!);
    const connector = getConnector(env, name);
    if (!connector) {
      return json({ error: "Connector not found.", code: "not_found" }, 404, origin, allowed);
    }

    const url = new URL(request.url);
    const q = url.searchParams.get("q") ?? "";
    const limitRaw = url.searchParams.get("limit");
    const limit = limitRaw ? Number.parseInt(limitRaw, 10) : 20;

    if (!connector.enabled) {
      return json(
        { connector: name, enabled: false, documents: [] },
        200,
        origin,
        allowed,
        { "Cache-Control": "no-store" },
      );
    }

    const documents = await searchConnectorDocuments(
      env.DB,
      name,
      q,
      Number.isFinite(limit) ? limit : 20,
    );
    return json(
      { connector: name, enabled: true, documents },
      200,
      origin,
      allowed,
      { "Cache-Control": "no-store" },
    );
  }

  return json({ error: "Not found" }, 404, origin, allowed);
}
