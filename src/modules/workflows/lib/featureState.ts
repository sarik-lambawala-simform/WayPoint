import {
  buildTickets,
  type Catalog,
  listFiles,
  mapFacts,
  type ProgressRead,
  readProgress,
} from "./api";
import { joinPath } from "./featurePaths";
import {
  chosenRoute,
  computeProgress,
  type Progress,
  repoListDirs,
} from "./progress";
import { type Resolved, resolveWorkflow } from "./workflowChoice";

const PROGRESS_FILE = "progress.yaml";

export type FeatureState = {
  resolved: Resolved;
  progress: Progress | null;
  route: string | null;
  /** True when the route was inferred from a `map.md` and is not in progress.yaml. */
  routeInferred: boolean;
  /** Files that could not be read: a progress.yaml that does not load. */
  problems: string[];
};

const problemOf = (r: ProgressRead) =>
  r.error ? `${r.error.file}: ${r.error.message}` : null;

/**
 * Reads the folder's progress.yaml, the repo's, and the files the gates look at, then computes
 * the progress. Gates only look at files; nothing runs.
 */
export async function loadFeatureState(
  featureDir: string,
  repoRoot: string,
  catalog: Catalog,
): Promise<FeatureState> {
  const [feature, repo] = await Promise.all([
    readProgress(featureDir),
    readProgress(repoRoot),
  ]);
  const resolved = resolveWorkflow(
    catalog,
    feature.file?.workflow,
    joinPath(featureDir, PROGRESS_FILE),
  );
  let progress: Progress | null = null;
  let route: string | null = feature.file?.route ?? null;
  let routeInferred = false;
  if ("entry" in resolved) {
    const workflow = resolved.entry.workflow;
    const [featureFiles, repoFiles, tickets, facts] = await Promise.all([
      listFiles(featureDir, [""]),
      listFiles(repoRoot, repoListDirs(workflow)),
      buildTickets(featureDir),
      mapFacts(featureDir),
    ]);
    ({ route, inferred: routeInferred } = chosenRoute(
      workflow,
      feature.file?.route,
      featureFiles,
    ));
    progress = computeProgress({
      workflow,
      route,
      featureFiles,
      repoFiles,
      buildTickets: tickets.map((t) => t.name),
      ticketStatuses: Object.fromEntries(
        tickets.map((t) => [t.name, t.status_key]),
      ),
      mapFacts: facts,
      repoProgress: repo.file,
      featureProgress: feature.file,
    });
  }
  return {
    resolved,
    progress,
    route,
    routeInferred,
    problems: [problemOf(feature), problemOf(repo)].filter(
      (p): p is string => p !== null,
    ),
  };
}
