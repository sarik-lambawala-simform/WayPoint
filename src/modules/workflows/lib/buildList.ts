import type { FeatureState } from "./featureState";

/** Where a Feature stands, as the Build panel's chip shows it. */
export type Chip =
  | { kind: "current"; stage: string } // the Stage name as the Route shows it
  | { kind: "done" }
  | { kind: "error"; message: string };

export type Row = { feature: string; chip: Chip; active: boolean };

export type BuildList = { inProgress: Row[]; done: Row[] };

function chipOf(state: FeatureState): Chip {
  if ("error" in state.resolved)
    return { kind: "error", message: state.resolved.error };
  if (state.problems.length > 0)
    return { kind: "error", message: state.problems.join("\n") };
  const stages = state.progress?.stages ?? [];
  if (stages.length === 0)
    return { kind: "error", message: "The workflow has no stages." };
  // No current Stage is what the tab title calls done, so the panel and the tab agree.
  const current = state.progress?.current ?? null;
  if (
    current === null ||
    stages.every((s) => s.state === "done" || s.state === "skipped")
  )
    return { kind: "done" };
  return { kind: "current", stage: stages[current].name };
}

const byName = (a: Row, b: Row) => a.feature.localeCompare(b.feature);

/**
 * The Build panel's list: Features in progress (an errored one among them) and finished ones,
 * each sorted by name, the focused tab's Feature marked.
 */
export function buildList(
  features: { name: string; state: FeatureState }[],
  activeFeature: string | null,
): BuildList {
  const rows = features.map(
    (f): Row => ({
      feature: f.name,
      chip: chipOf(f.state),
      active: f.name === activeFeature,
    }),
  );
  return {
    inProgress: rows.filter((r) => r.chip.kind !== "done").sort(byName),
    done: rows.filter((r) => r.chip.kind === "done").sort(byName),
  };
}
