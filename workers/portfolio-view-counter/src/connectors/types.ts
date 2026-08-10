export type ConnectorPermission = "read";

export type ConnectorConfig = {
  name: string;
  sourceType:
    | "chatgpt_export"
    | "notes_export"
    | "filesystem_allowlist"
    | "drive"
    | "gmail"
    | "archive";
  permissions: ConnectorPermission[];
  allowedPaths?: string[];
  ownerOnly: true;
  enabled: boolean;
};
