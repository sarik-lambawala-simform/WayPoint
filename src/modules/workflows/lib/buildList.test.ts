import { describe, expect, it } from "vitest";
import type { Workflow } from "./api";
import { buildList } from "./buildList";
import type { FeatureState } from "./featureState";
import { computeProgress, type ProgressFile } from "./progress";

const workflow: Workflow = {
  id: "w",
  title: "W",
  description: "",
  stages: [
    { name: "Spec", done_when: "confirm", routes: { fast: { name: "Brief" } } },
    { name: "Build", done_when: "confirm", optional: true },
  ] as unknown as Workflow["stages"],
};

const stateOf = (
  featureProgress: ProgressFile | null,
  route: string | null = null,
): FeatureState => ({
  resolved: {
    entry: { workflow } as unknown as Extract<
      FeatureState["resolved"],
      { entry: unknown }
    >["entry"],
  },
  progress: computeProgress({
    workflow,
    route,
    featureFiles: [],
    repoFiles: [],
    repoProgress: null,
    featureProgress,
  }),
  route,
  routeInferred: false,
  problems: [],
});

const at = "2026-01-01";
const f = (name: string, state: FeatureState) => ({ name, state });

describe("buildList", () => {
  it("sorts each section by name", () => {
    const list = buildList(
      [
        f("b", stateOf(null)),
        f("a", stateOf(null)),
        f(
          "z",
          stateOf({
            stages: { Spec: { confirmed: at }, Build: { confirmed: at } },
          }),
        ),
        f(
          "y",
          stateOf({
            stages: { Spec: { confirmed: at }, Build: { confirmed: at } },
          }),
        ),
      ],
      null,
    );
    expect(list.inProgress.map((r) => r.feature)).toEqual(["a", "b"]);
    expect(list.done.map((r) => r.feature)).toEqual(["y", "z"]);
  });

  it("is done when every Stage is done or skipped", () => {
    const list = buildList(
      [
        f(
          "x",
          stateOf({
            stages: { Spec: { confirmed: at }, Build: { skipped: at } },
          }),
        ),
      ],
      null,
    );
    expect(list.done).toEqual([
      { feature: "x", chip: { kind: "done" }, active: false },
    ]);
    expect(list.inProgress).toEqual([]);
  });

  it("shows the first Stage as current for a Feature with nothing recorded", () => {
    expect(buildList([f("x", stateOf(null))], null).inProgress[0].chip).toEqual(
      {
        kind: "current",
        stage: "Spec",
      },
    );
  });

  it("shows the Stage name as the Route renames it", () => {
    expect(
      buildList([f("x", stateOf(null, "fast"))], null).inProgress[0].chip,
    ).toEqual({ kind: "current", stage: "Brief" });
  });

  it("puts a Workflow that does not load among the work in progress as an error", () => {
    const bad: FeatureState = {
      resolved: { error: 'the workflow "nope" does not load.' },
      progress: null,
      route: null,
      routeInferred: false,
      problems: [],
    };
    const list = buildList([f("x", bad)], null);
    expect(list.done).toEqual([]);
    expect(list.inProgress[0].chip).toEqual({
      kind: "error",
      message: 'the workflow "nope" does not load.',
    });
  });

  it("puts a progress file that does not load among the work in progress as an error", () => {
    const finished = stateOf({
      stages: { Spec: { confirmed: at }, Build: { confirmed: at } },
    });
    const list = buildList(
      [f("x", { ...finished, problems: ["/r/progress.yaml: bad yaml"] })],
      null,
    );
    expect(list.done).toEqual([]);
    expect(list.inProgress[0].chip).toEqual({
      kind: "error",
      message: "/r/progress.yaml: bad yaml",
    });
  });

  it("marks the focused tab's Feature active", () => {
    const list = buildList([f("a", stateOf(null)), f("b", stateOf(null))], "b");
    expect(list.inProgress.map((r) => r.active)).toEqual([false, true]);
    expect(buildList([f("a", stateOf(null))], null).inProgress[0].active).toBe(
      false,
    );
  });
});
