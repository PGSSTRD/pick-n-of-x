import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RuntimeConfig } from "../config/runtime";
import { emitEvent } from "./events";

const config: RuntimeConfig = {
  language: "english",
  crUserId: "opaque-user",
  subAppId: "pick-n-of-x",
  isFileOrigin: true,
  trialsPerLevel: 1,
};

describe("Curious Reader events", () => {
  beforeEach(() => {
    delete window.ReactNativeWebView;
  });

  it("silently no-ops outside the container", () => {
    expect(() => emitEvent(config, { type: "session_started", lang: "english" })).not.toThrow();
  });

  it("posts one well-formed envelope", () => {
    const postMessage = vi.fn();
    window.ReactNativeWebView = { postMessage };
    emitEvent(config, {
      type: "target_selected",
      lang: "english",
      level_id: "001",
      selected_target: true,
    });
    expect(postMessage).toHaveBeenCalledTimes(1);
    const message = JSON.parse(String(postMessage.mock.calls[0]?.[0]));
    expect(message).toMatchObject({
      type: "cr_event",
      payload: {
        cr_user_id: "opaque-user",
        sub_app_id: "pick-n-of-x",
        payload_version: 1,
        collection: "user_sessions_data",
        data: { type: "target_selected", lang: "english" },
      },
    });
    expect(message.payload.payload_id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(message.payload.options).toBeUndefined();
  });

  it("isolates bridge failures", () => {
    window.ReactNativeWebView = {
      postMessage: () => {
        throw new Error("bridge unavailable");
      },
    };
    expect(() => emitEvent(config, { type: "session_started", lang: "english" })).not.toThrow();
  });
});
