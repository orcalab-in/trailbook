/** Registers the hand-written service worker (public/sw.js — see
 * DECISIONS.md M7-01). Safe to call unconditionally: no-ops in browsers
 * without support, and registering the same URL again is a cheap no-op
 * per the Service Worker spec. */
export function registerServiceWorker(): void {
  if (!("serviceWorker" in navigator)) return;
  void navigator.serviceWorker.register("/sw.js");
}
