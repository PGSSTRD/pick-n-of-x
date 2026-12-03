import type { ContentDiagnostic } from "./types";

export async function loadText(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("GET", path, true);
    request.responseType = "text";
    request.onload = () => {
      if (request.status === 0 || (request.status >= 200 && request.status < 300)) {
        resolve(request.responseText);
        return;
      }
      reject(new Error(`XHR ${request.status} for ${path}`));
    };
    request.onerror = () => reject(new Error(`XHR network error for ${path}`));
    request.send();
  });
}

export function diagnostic(
  code: string,
  path: string,
  message: string,
): ContentDiagnostic {
  return { code, path, message };
}
