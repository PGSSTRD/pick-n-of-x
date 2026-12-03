import { useEffect, useState } from "react";
import { readRuntimeConfig, type RuntimeConfig } from "./config/runtime";
import { loadContent } from "./content/loader";
import { ContentValidationError } from "./content/parser";
import type { ContentDiagnostic, PickNContent } from "./content/types";
import { ErrorState } from "./ui/ErrorState";
import { Game } from "./ui/Game";

interface AppFailure {
  readonly diagnostics?: readonly ContentDiagnostic[];
  readonly kind: "content" | "runtime";
  readonly message: string;
}

export function App() {
  const [config, setConfig] = useState<RuntimeConfig | null>(null);
  const [content, setContent] = useState<PickNContent | null>(null);
  const [failure, setFailure] = useState<AppFailure | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const runtime = readRuntimeConfig();
        if (!active) return;
        setConfig(runtime);
        const loaded = await loadContent(runtime.language, runtime.trialsPerLevel);
        if (active) setContent(loaded);
      } catch (error) {
        if (!active) return;
        if (error instanceof ContentValidationError) {
          setFailure({
            kind: "content",
            diagnostics: error.diagnostics,
            message: "The activity content is incomplete. Please ask a teacher or content administrator for help.",
          });
          return;
        }
        setFailure({
          kind: "runtime",
          message: error instanceof Error ? error.message : "The game could not be loaded.",
        });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (failure) {
    return failure.kind === "content" ? (
      <ErrorState
        title="This activity could not be loaded"
        message={failure.message}
        diagnostics={failure.diagnostics}
      />
    ) : (
      <ErrorState
        title="Something went wrong"
        message={failure.message}
        reload={() => window.location.reload()}
      />
    );
  }
  if (content === null || config === null) {
    return (
      <main className="state-panel" aria-live="polite">
        <section className="loading-card">
          <div className="loading-spinner" aria-hidden="true" />
          <p>Loading game…</p>
        </section>
      </main>
    );
  }
  return <Game content={content} config={config} />;
}
