// An in-app signal: a Feature tab sends it after it records a Stage change, and the Build panel
// reloads. Nothing touches the disk.

const EVENT = "waypoint:features-changed";

/** Tells the Build panel that a Feature's recorded progress changed (or a Feature was created). */
export const announceFeaturesChanged = () =>
  window.dispatchEvent(new Event(EVENT));

/** Calls `fn` on every announcement; returns the way to stop. */
export function onFeaturesChanged(fn: () => void): () => void {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}
