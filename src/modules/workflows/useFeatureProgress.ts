import { useCallback, useEffect, useRef, useState } from "react";
import { type Catalog, type ProgressUpdate, recordProgress } from "./lib/api";
import { announceFeaturesChanged } from "./lib/featureSignal";
import { type FeatureState, loadFeatureState } from "./lib/featureState";

/**
 * Holds a Feature's state, loaded by `loadFeatureState`. It reloads on mount, on window focus
 * and after every record, never on a timer.
 */
export function useFeatureProgress(
  featureDir: string,
  repoRoot: string,
  catalog: Catalog,
) {
  const [state, setState] = useState<FeatureState | null>(null);
  const catalogRef = useRef(catalog);
  catalogRef.current = catalog;
  const seq = useRef(0);
  const stateRef = useRef<FeatureState | null>(null);
  stateRef.current = state;

  const refresh = useCallback(async () => {
    const mine = ++seq.current;
    const next = await loadFeatureState(
      featureDir,
      repoRoot,
      catalogRef.current,
    );
    if (mine !== seq.current) return;
    setState(next);
  }, [featureDir, repoRoot]);

  useEffect(() => {
    const run = () =>
      refresh().catch((e) => console.error("could not read the progress", e));
    run();
    window.addEventListener("focus", run);
    return () => window.removeEventListener("focus", run);
  }, [refresh, catalog]);

  /** `dir` is the feature folder, or the repo root for a `scope: repo` stage. */
  const record = useCallback(
    async (update: ProgressUpdate, dir: string = featureDir) => {
      try {
        // Acting in the feature folder on an inferred route writes it first, so the record never falls back to the plain one.
        const current = stateRef.current;
        if (
          current?.routeInferred &&
          update.kind !== "route" &&
          dir === featureDir
        )
          await recordProgress(featureDir, {
            kind: "route",
            route: current.route,
          });
        await recordProgress(dir, update);
        announceFeaturesChanged(); // the Build panel reloads
      } catch (e) {
        console.error("could not record the progress", e);
      }
      await refresh().catch((e) =>
        console.error("could not read the progress", e),
      );
    },
    [featureDir, refresh],
  );

  return { state, record, refresh };
}
