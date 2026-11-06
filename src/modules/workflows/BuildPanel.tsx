import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useSpaces } from "@/modules/spaces";
import { listFeatures, resolveRepoRoot } from "./lib/api";
import { buildRows } from "./lib/buildList";

type Props = {
  /** False while the sidebar is collapsed; nothing loads then. */
  visible: boolean;
  /** The Feature of the focused tab, if the focused tab is a Feature tab. */
  activeFeature: { repoRoot: string; feature: string } | null;
  onOpenFeature: (repoRoot: string, feature: string) => void;
};

/** The sidebar's Build view: the active Space's Features, one row each. */
export function BuildPanel({ visible, activeFeature, onOpenFeature }: Props) {
  const root = useSpaces(
    (s) => s.spaces.find((x) => x.id === s.activeId)?.root ?? null,
  );
  const [loaded, setLoaded] = useState<{
    repoRoot: string;
    features: string[];
  } | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    try {
      const repoRoot = root ? await resolveRepoRoot(root) : null;
      const features = repoRoot ? await listFeatures(repoRoot) : [];
      if (mine === seq.current)
        setLoaded(repoRoot ? { repoRoot, features } : null);
    } catch (e) {
      console.error("could not list the features", e);
      if (mine === seq.current) setLoaded(null);
    }
  }, [root]);

  useEffect(() => {
    if (!visible) return;
    setLoaded(null); // never show the previous Space's rows while the new list loads
    void load();
  }, [visible, load]);

  const rows = loaded
    ? buildRows(
        loaded.features,
        activeFeature && activeFeature.repoRoot === loaded.repoRoot
          ? activeFeature.feature
          : null,
      )
    : [];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="px-3 pb-1 pt-2 text-[11px] font-medium text-muted-foreground">
        Features
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-1.5">
        {rows.map((r) => (
          <li key={r.feature}>
            <button
              type="button"
              onClick={() =>
                loaded && onOpenFeature(loaded.repoRoot, r.feature)
              }
              className={cn(
                "flex w-full items-center rounded-md px-2 py-1 text-left text-[12px] outline-none hover:bg-foreground/[0.045] focus-visible:ring-2 focus-visible:ring-primary/40",
                r.active && "bg-foreground/[0.07]",
              )}
            >
              <span className="min-w-0 flex-1 truncate">{r.feature}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
