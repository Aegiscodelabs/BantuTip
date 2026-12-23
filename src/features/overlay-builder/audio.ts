/**
 * Safe, zero-dependency Web Audio API synthesizer for notification chimes.
 * Works offline, no external audio files needed, respects browser audio policies.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Play a pleasant, melodic 3-tone notification chime (F5 -> A5 -> C6).
 */
export function playAlertChime(volume=100): void {
  if (typeof Audio === 'undefined') return;
  const audio = new Audio('/ck/cengkring.wav');
  audio.volume=Math.min(1,Math.max(0,volume/100)); if(audio.volume)audio.play().catch(() => synthFallback(audio.volume));
}

function synthFallback(volume:number) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const notes = [698.46, 880.0, 1046.5]; // F5, A5, C6 (warm major chord)
    const now = ctx.currentTime;

    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + index * 0.09);

      gain.gain.setValueAtTime(0.001, now + index * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.2*volume, now + index * 0.09 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.09 + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + index * 0.09);
      osc.stop(now + index * 0.09 + 0.4);
    });
  } catch (err) {
    // Gracefully ignore audio errors (e.g. user hasn't interacted yet)
    console.debug('[Audio] Notification chime skipped:', err);
  }
}

