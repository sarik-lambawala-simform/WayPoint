/** The Features the Build panel shows: sorted by name, the focused tab's one marked. */
export type BuildRow = { feature: string; active: boolean };

export function buildRows(
  features: string[],
  activeFeature: string | null,
): BuildRow[] {
  return [...features]
    .sort((a, b) => a.localeCompare(b))
    .map((feature) => ({ feature, active: feature === activeFeature }));
}
