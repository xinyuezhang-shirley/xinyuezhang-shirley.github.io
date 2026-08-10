import type { ConnectorConfig } from "./types";

export type ConnectorEnv = {
  /** Comma-separated connector names explicitly enabled (default: all disabled). */
  CONNECTORS_ENABLED?: string;
  /** Comma-separated allowlisted paths for filesystem_allowlist (future companion). */
  CONNECTOR_FILESYSTEM_ALLOWLIST_PATHS?: string;
};

const BASE_CONNECTORS: Array<Omit<ConnectorConfig, "enabled">> = [
  {
    name: "chatgpt_export",
    sourceType: "chatgpt_export",
    permissions: ["read"],
    ownerOnly: true,
  },
  {
    name: "notes_export",
    sourceType: "notes_export",
    permissions: ["read"],
    ownerOnly: true,
  },
  {
    name: "filesystem_allowlist",
    sourceType: "filesystem_allowlist",
    permissions: ["read"],
    ownerOnly: true,
  },
  {
    name: "drive",
    sourceType: "drive",
    permissions: ["read"],
    ownerOnly: true,
  },
  {
    name: "gmail",
    sourceType: "gmail",
    permissions: ["read"],
    ownerOnly: true,
  },
  {
    name: "archive",
    sourceType: "archive",
    permissions: ["read"],
    ownerOnly: true,
  },
];

function parseEnabledNames(raw: string | undefined): Set<string> {
  if (!raw?.trim()) return new Set();
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
}

function parseAllowedPaths(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function isConnectorEnabled(env: ConnectorEnv, name: string): boolean {
  return parseEnabledNames(env.CONNECTORS_ENABLED).has(name);
}

export function listConnectors(env: ConnectorEnv): ConnectorConfig[] {
  const fsPaths = parseAllowedPaths(env.CONNECTOR_FILESYSTEM_ALLOWLIST_PATHS);
  return BASE_CONNECTORS.map((base) => ({
    ...base,
    allowedPaths: base.name === "filesystem_allowlist" ? fsPaths : base.allowedPaths,
    enabled: isConnectorEnabled(env, base.name),
  }));
}

export function getConnector(env: ConnectorEnv, name: string): ConnectorConfig | null {
  const found = listConnectors(env).find((c) => c.name === name);
  return found ?? null;
}

/**
 * Returns true when `requested` resolves under `base` without path traversal.
 * Used for filesystem allowlist checks — default deny on any escape attempt.
 */
export function preventPathTraversal(base: string, requested: string): boolean {
  if (!base || !requested) return false;
  if (base.includes("\0") || requested.includes("\0")) return false;

  const normalize = (p: string) => p.split("/").filter(Boolean).join("/");
  const normBase = normalize(base);
  const normReq = normalize(requested);

  if (!normBase || !normReq) return false;
  if (normBase.split("/").some((part) => part === "..")) return false;
  if (normReq.split("/").some((part) => part === "..")) return false;

  if (normReq === normBase) return true;
  return normReq.startsWith(`${normBase}/`);
}
