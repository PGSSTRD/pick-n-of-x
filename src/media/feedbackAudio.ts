export type FeedbackKind = "positive" | "negative";

let audioContext: AudioContext | null = null;
let activeOscillators: readonly OscillatorNode[] = [];

function getContext(): AudioContext | null {
  if (typeof window.AudioContext !== "function") return null;
  audioContext ??= new AudioContext();
  return audioContext;
}

export async function playFeedback(kind: FeedbackKind): Promise<void> {
  const context = getContext();
  if (context === null) return;
  await context.resume();
  activeOscillators.forEach((oscillator) => {
    try {
      oscillator.stop();
    } catch {
      // Already stopped.
    }
  });

  const frequencies = kind === "positive" ? [523.25, 659.25] : [220, 174.61];
  const start = context.currentTime;
  activeOscillators = frequencies.map((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start + index * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.16, start + index * 0.08 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + index * 0.08 + 0.24);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start + index * 0.08);
    oscillator.stop(start + index * 0.08 + 0.25);
    return oscillator;
  });

  await new Promise<void>((resolve) => {
    window.setTimeout(resolve, 360);
  });
}

export function stopFeedback(): void {
  activeOscillators.forEach((oscillator) => {
    try {
      oscillator.stop();
    } catch {
      // Already stopped.
    }
  });
  activeOscillators = [];
}
