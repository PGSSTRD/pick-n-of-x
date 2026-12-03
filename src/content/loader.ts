import type { Language } from "../config/runtime";
import { loadText } from "./binaryLoader";
import { parseContentText } from "./parser";
import type { PickNContent } from "./types";

export async function loadContent(
  language: Language,
  trialsPerLevel: number,
): Promise<PickNContent> {
  const text = await loadText(`./lang/${language}/pick_n_x.json`);
  return parseContentText(text, trialsPerLevel);
}
