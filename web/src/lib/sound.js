// Short chime for new messages / notifications (browsers only allow it after the user has interacted with the page)
let audio;
let last = 0;
export function playNotify() {
  try {
    if (Date.now() - last < 1500) return;
    last = Date.now();
    audio ||= new Audio('/notify.mp3');
    audio.volume = 0.7;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } catch { /* ignore */ }
}
