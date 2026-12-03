/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TRIALS_PER_LEVEL?: string;
  readonly VITE_SUB_APP_ID?: string;
}

interface Window {
  ReactNativeWebView?: {
    postMessage(message: string): void;
  };
}
