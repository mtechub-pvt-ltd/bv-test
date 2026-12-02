/**
 * Ensures only one <video>/<audio> element plays at a time.
 * When any media starts playing, every other playing media element is paused.
 * Silent hover previews (muted + loop) are ignored so they never interrupt
 * the video the user is actually watching. Opt out with data-allow-concurrent.
 */
let installed = false;

export function installSingleMediaPlayback() {
  if (installed || typeof document === "undefined") return;
  installed = true;

  // "play" does not bubble, so listen in the capture phase on document.
  document.addEventListener(
    "play",
    (e) => {
      const current = e.target;
      if (!current || !(current instanceof HTMLMediaElement)) return;
      if (current.muted && current.loop) return;
      if (current.hasAttribute("data-allow-concurrent")) return;

      document.querySelectorAll("video, audio").forEach((el) => {
        if (el !== current && !el.paused && !el.ended) {
          try {
            el.pause();
          } catch (_) {}
        }
      });
    },
    true
  );
}
