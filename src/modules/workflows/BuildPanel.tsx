import { cn } from "@/lib/utils";
import { useSpaces } from "@/modules/spaces";
import { ArrowDown01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchCatalog, listFeatures, resolveRepoRoot } from "./lib/api";
import {
  type BuildList,
  buildList,
  type Chip,
  type Row,
} from "./lib/buildList";
import { featureDirOf } from "./lib/featurePaths";
import { onFeaturesChanged } from "./lib/featureSignal";
import { type FeatureState, loadFeatureState } from "./lib/featureState";

type Props = {
  /** False while the sidebar is collapsed; nothing loads then. */
  visible: boolean;
  /** The Feature of the focused tab, if the focused tab is a Feature tab. */
  activeFeature: { repoRoot: string; feature: string } | null;
  onOpenFeature: (repoRoot: string, feature: string) => void;
  /** The palette's "New feature". */
  onNewFeature: () => void;
  /** The palette's "Open repo". */
  onOpenRepo: () => void;
};

/** What the panel shows; `list` carries the Features, the rest are the states without one. */
export type PanelState =
  | { kind: "loading" }
  | { kind: "notRepo" }
  | { kind: "error"; message: string }
  | { kind: "list"; list: BuildList };

type Loaded = {
  repoRoot: string;
  features: { name: string; state: FeatureState }[];
};

const failed = (e: unknown): FeatureState => ({
  resolved: { error: `Could not read the Feature: ${e}` },
  progress: null,
  route: null,
  routeInferred: false,
  problems: [],
});

const CHIP_TONE: Record<Chip["kind"], string> = {
  current: "bg-primary/15 text-primary",
  done: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  error: "bg-destructive/15 text-destructive",
};

function ChipView({ chip }: { chip: Chip }) {
  const text =
    chip.kind === "current"
      ? `${chip.stage} · current`
      : chip.kind === "done"
        ? "done"
        : "error";
  const spoken = chip.kind === "current" ? `${chip.stage}, current` : text;
  return (
    <span
      title={chip.kind === "error" ? chip.message : undefined}
      className={cn(
        "ml-2 shrink-0 rounded px-1.5 py-px text-[10px] leading-4",
        CHIP_TONE[chip.kind],
      )}
    >
      <span className="sr-only">{spoken}</span>
      <span aria-hidden>{text}</span>
    </span>
  );
}

function RowView({ row, onOpen }: { row: Row; onOpen: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "flex w-full items-center rounded-md px-2 py-1 text-left text-[12px] outline-none hover:bg-foreground/[0.045] focus-visible:ring-2 focus-visible:ring-primary/40",
          row.active && "bg-foreground/[0.07]",
        )}
      >
        <span className="min-w-0 flex-1 truncate">{row.feature}</span>
        <ChipView chip={row.chip} />
      </button>
    </li>
  );
}

type ViewProps = {
  state: PanelState;
  doneOpen: boolean;
  onToggleDone: () => void;
  onOpen: (feature: string) => void;
  onNewFeature: () => void;
  onOpenRepo: () => void;
};

const ACTION =
  "rounded-md px-2 py-1 text-[11px] font-medium text-primary outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40";

function Message({
  text,
  action,
  onAction,
}: {
  text: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-2 px-3 py-2 text-[12px] text-muted-foreground">
      <p className="break-words">{text}</p>
      {action && (
        <button type="button" onClick={onAction} className={ACTION}>
          {action}
        </button>
      )}
    </div>
  );
}

/** The panel's markup for a given state; holds no loading of its own. */
export function BuildPanelView({
  state,
  doneOpen,
  onToggleDone,
  onOpen,
  onNewFeature,
  onOpenRepo,
}: ViewProps) {
  const list = state.kind === "list" ? state.list : null;
  const empty = list && !list.inProgress.length && !list.done.length;
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="flex items-center justify-between px-3 pb-1 pt-2">
        <span className="text-[11px] font-medium text-muted-foreground">
          Features
        </span>
        <button type="button" onClick={onNewFeature} className={ACTION}>
          + New feature
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-1.5">
        {state.kind === "loading" && <Message text="Loading Features…" />}
        {state.kind === "notRepo" && (
          <Message
            text="This Space is not a git repo."
            action="Open repo"
            onAction={onOpenRepo}
          />
        )}
        {state.kind === "error" && (
          <Message text={`Could not read the repo: ${state.message}`} />
        )}
        {empty && (
          <Message
            text="No Features yet."
            action="+ New feature"
            onAction={onNewFeature}
          />
        )}
        {list && !empty && (
          <>
            <ul>
              {list.inProgress.map((r) => (
                <RowView
                  key={r.feature}
                  row={r}
                  onOpen={() => onOpen(r.feature)}
                />
              ))}
            </ul>
            {list.done.length > 0 && (
              <div className="mt-1">
                <button
                  type="button"
                  aria-expanded={doneOpen}
                  onClick={onToggleDone}
                  className="flex w-full items-center gap-1 rounded-md px-2 py-1 text-left text-[11px] font-medium text-muted-foreground outline-none hover:bg-foreground/[0.045] focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <HugeiconsIcon
                    icon={doneOpen ? ArrowDown01Icon : ArrowRight01Icon}
                    size={12}
                  />
                  Done ({list.done.length})
                </button>
                {doneOpen && (
                  <ul>
                    {list.done.map((r) => (
                      <RowView
                        key={r.feature}
                        row={r}
                        onOpen={() => onOpen(r.feature)}
                      />
                    ))}
                  </ul>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** The sidebar's Build view: the active Space's Features, one row each. */
export function BuildPanel({
  visible,
  activeFeature,
  onOpenFeature,
  onNewFeature,
  onOpenRepo,
}: Props) {
  const root = useSpaces(
    (s) => s.spaces.find((x) => x.id === s.activeId)?.root ?? null,
  );
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  // Why there is no list: the Space is not a repo, or the repo could not be read.
  const [problem, setProblem] = useState<
    { kind: "notRepo" } | { kind: "error"; message: string } | null
  >(null);
  const [doneOpen, setDoneOpen] = useState(false);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    try {
      const repoRoot = root ? await resolveRepoRoot(root) : null;
      if (!repoRoot) {
        if (mine === seq.current) {
          setLoaded(null);
          setProblem({ kind: "notRepo" });
        }
        return;
      }
      const [names, catalog] = await Promise.all([
        listFeatures(repoRoot),
        fetchCatalog(repoRoot),
      ]);
      const features = await Promise.all(
        names.map(async (name) => ({
          name,
          state: await loadFeatureState(
            featureDirOf(repoRoot, name),
            repoRoot,
            catalog,
          ).catch(failed),
        })),
      );
      if (mine === seq.current) {
        setLoaded({ repoRoot, features });
        setProblem(null);
      }
    } catch (e) {
      console.error("could not list the features", e); // a list already shown stays
      if (mine === seq.current)
        setProblem({ kind: "error", message: String(e) });
    }
  }, [root]);

  // Never show the previous Space's rows while the new Space's list loads.
  // biome-ignore lint/correctness/useExhaustiveDependencies: clears on a Space switch only
  useEffect(() => {
    setLoaded(null);
    setProblem(null);
  }, [root]);

  // Reload when shown, on window focus and on a Stage record; a hidden panel loads nothing.
  useEffect(() => {
    if (!visible) return;
    const run = () => void load();
    run();
    window.addEventListener("focus", run);
    const stop = onFeaturesChanged(run);
    return () => {
      window.removeEventListener("focus", run);
      stop();
      seq.current++; // a load still in flight is dropped
    };
  }, [visible, load]);

  const state: PanelState = loaded
    ? {
        kind: "list",
        list: buildList(
          loaded.features,
          activeFeature && activeFeature.repoRoot === loaded.repoRoot
            ? activeFeature.feature
            : null,
        ),
      }
    : (problem ?? { kind: "loading" });

  return (
    <BuildPanelView
      state={state}
      doneOpen={doneOpen}
      onToggleDone={() => setDoneOpen((v) => !v)}
      onOpen={(feature) => loaded && onOpenFeature(loaded.repoRoot, feature)}
      onNewFeature={onNewFeature}
      onOpenRepo={onOpenRepo}
    />
  );
}
