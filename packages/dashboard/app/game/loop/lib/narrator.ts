// Pre-recorded voice over for each beat. Audio files live in /game/loop-audio.
const KEY = 'arenza_loop_voice_v1';
let current: HTMLAudioElement | null = null;
let cancel: (() => void) | null = null;

export function voiceOn(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(KEY) !== 'off';
}
export function setVoice(on: boolean) {
  localStorage.setItem(KEY, on ? 'on' : 'off');
  if (!on) stopVoice();
}
export function stopVoice() {
  if (current) { current.pause(); current = null; }
  if (cancel) { cancel(); cancel = null; }
}
// Resolves when the clip ends, or right away if voice is off or the browser blocks audio.
export function speak(i: number): Promise<void> {
  stopVoice();
  if (!voiceOn() || typeof Audio === 'undefined') return Promise.resolve();
  return new Promise<void>(resolve => {
    const a = new Audio(`/game/loop-audio/step-${String(i).padStart(2, '0')}.mp3?v=2`);
    current = a;
    const done = () => { if (current === a) current = null; cancel = null; resolve(); };
    cancel = done;
    a.onended = done; a.onerror = done;
    a.play().catch(done);
  });
}
