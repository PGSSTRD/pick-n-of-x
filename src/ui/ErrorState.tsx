import type { ContentDiagnostic } from "../content/types";

interface ErrorStateProps {
  readonly title: string;
  readonly message: string;
  readonly diagnostics?: readonly ContentDiagnostic[];
  readonly reload?: () => void;
}

export function ErrorState({
  title,
  message,
  diagnostics,
  reload,
}: ErrorStateProps) {
  return (
    <main className="state-panel" aria-labelledby="error-title">
      <section className="state-card">
        <div className="error-icon" aria-hidden="true">!</div>
        <h1 id="error-title" tabIndex={-1}>{title}</h1>
        <p>{message}</p>
        {reload && <button className="primary-button" onClick={reload}>Reload</button>}
        {diagnostics && diagnostics.length > 0 && import.meta.env.DEV && (
          <details className="diagnostics">
            <summary>Technical details</summary>
            <ul>
              {diagnostics.map((item, index) => (
                <li key={`${item.code}-${item.path}-${index}`}>
                  <code>{item.code}</code> <code>{item.path}</code>: {item.message}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
    </main>
  );
}
