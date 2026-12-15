// Optional soft audio feedback via WebAudio — no asset files.
import { state } from './store.js';
let ctx;
function tone(freq, start, dur, vol = 0.05) {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start;
  o.type = 'sine'; o.frequency.value = freq; o.connect(g); g.connect(ctx.destination);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.05);
}
export const sound = {
  tick() { if (state.settings.sound) try { tone(880, 0, 0.12, 0.03); } catch (e) {} },
  step() { if (state.settings.sound) try { tone(660, 0, 0.14); tone(990, 0.08, 0.18); } catch (e) {} },
  done() { if (state.settings.sound) try { tone(523, 0, 0.3); tone(659, 0.18, 0.3); tone(784, 0.36, 0.5); } catch (e) {} },
};
export function systemNotify(title, body) {
  if (!state.settings.notify || !('Notification' in window)) return;
  const send = () => { try { new Notification(title, { body, silent: true }); } catch (e) {} };
  if (Notification.permission === 'granted') send();
  else if (Notification.permission !== 'denied') Notification.requestPermission().then(p => p === 'granted' && send());
}
