export type Language = "english";

export interface RuntimeConfig {
  readonly language: Language;
  readonly crUserId: string;
  readonly subAppId: string;
  readonly isFileOrigin: boolean;
  readonly trialsPerLevel: number;
}

const LANGUAGE_PATTERN = /^[a-z0-9-]+$/;

export function readRuntimeConfig(
  location: Pick<Location, "protocol" | "search"> = window.location,
): RuntimeConfig {
  const params = new URLSearchParams(location.search);
  const requestedLanguage = params.get("cr_lang");

  if (requestedLanguage !== null && !LANGUAGE_PATTERN.test(requestedLanguage)) {
    throw new Error("Invalid language identifier.");
  }

  if (requestedLanguage !== null && requestedLanguage !== "english") {
    throw new Error(`Unsupported language: ${requestedLanguage}`);
  }

  const configuredTrialCount = Number(import.meta.env.VITE_TRIALS_PER_LEVEL ?? "1");
  if (!Number.isInteger(configuredTrialCount) || configuredTrialCount < 1) {
    throw new Error("VITE_TRIALS_PER_LEVEL must be a positive integer.");
  }

  return {
    language: "english",
    crUserId: params.get("cr_user_id") ?? "",
    subAppId: import.meta.env.VITE_SUB_APP_ID ?? "pick-n-of-x",
    isFileOrigin: location.protocol === "file:",
    trialsPerLevel: configuredTrialCount,
  };
}
