import { useCallback, useRef } from 'react';

/** Short two-note chime via Web Audio (no audio file, works offline). Needs one user tap first. */
export function useChime() {
  const contextRef = useRef<AudioContext | null>(null);
  return useCallback(() => {
    try {
      contextRef.current ??= new AudioContext();
      const context = contextRef.current;
      [880, 1320].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = context.currentTime + index * 0.18;
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.4);
      });
    } catch {
      // Audio is a nice-to-have; the dashboard itself is the notification surface.
    }
  }, []);
}
