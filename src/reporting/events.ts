import type { RuntimeConfig } from "../config/runtime";

type JsonPrimitive = string | number | boolean | null;
export type JsonValue =
  | JsonPrimitive
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };

export interface EventData {
  readonly type: string;
  readonly lang: string;
  readonly [key: string]: JsonValue;
}

function uuidV4(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = [...bytes].map((value) => value.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10).join("")}`;
}

export function emitEvent(config: RuntimeConfig, data: EventData): void {
  try {
    const postMessage = window.ReactNativeWebView?.postMessage;
    if (typeof postMessage !== "function") return;
    const message = JSON.stringify({
      type: "cr_event",
      payload: {
        payload_id: uuidV4(),
        cr_user_id: config.crUserId,
        sub_app_id: config.subAppId,
        payload_version: 1,
        collection: "user_sessions_data",
        timestamp: new Date().toISOString(),
        data,
      },
    });
    if (message.length > 64 * 1024) throw new Error("Event message exceeds 64 KB.");
    postMessage.call(window.ReactNativeWebView, message);
  } catch {
    // Reporting is intentionally fire-and-forget and cannot break gameplay.
  }
}
