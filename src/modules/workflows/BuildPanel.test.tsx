import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BuildPanelView, type PanelState } from "./BuildPanel";

const handlers = () => ({
  onOpen: vi.fn(),
  onNewFeature: vi.fn(),
  onOpenRepo: vi.fn(),
  onToggleDone: vi.fn(),
});

const render = (state: PanelState, doneOpen = false) => {
  const h = handlers();
  const html = renderToStaticMarkup(
    <BuildPanelView state={state} doneOpen={doneOpen} {...h} />,
  );
  return { html, h };
};

type Elem = { props: { onClick?: () => void; children?: unknown } };

/** Walks the element tree (calling function components) and returns the button with this text. */
function findButton(node: unknown, text: string): Elem | null {
  if (node == null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const n of node) {
      const f = findButton(n, text);
      if (f) return f;
    }
    return null;
  }
  const el = node as { type: unknown; props: Elem["props"] };
  if (typeof el.type === "function") {
    return findButton((el.type as (p: unknown) => unknown)(el.props), text);
  }
  if (el.type === "button" && textOf(el.props.children).includes(text)) {
    return el as Elem;
  }
  return findButton(el.props?.children, text);
}

function textOf(node: unknown): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  const el = node as { type: unknown; props: { children?: unknown } };
  if (typeof el.type === "function") {
    return textOf((el.type as (p: unknown) => unknown)(el.props));
  }
  return textOf(el.props?.children);
}

const row = (feature: string, done = false) => ({
  feature,
  active: false,
  chip: done
    ? ({ kind: "done" } as const)
    : ({ kind: "current", stage: "Spec" } as const),
});

describe("BuildPanelView", () => {
  it("says there are no Features and offers + New feature", () => {
    const { html } = render({
      kind: "list",
      list: { inProgress: [], done: [] },
    });
    expect(html).toContain("No Features yet.");
    expect(html.match(/\+ New feature/g)).toHaveLength(2); // header and empty state
  });

  it("says the Space is not a git repo and offers Open repo", () => {
    const { html } = render({ kind: "notRepo" });
    expect(html).toContain("not a git repo");
    expect(html).toContain("Open repo");
  });

  it("shows the error text inline", () => {
    const { html } = render({ kind: "error", message: "boom" });
    expect(html).toContain("boom");
  });

  it("shows a loading message", () => {
    expect(render({ kind: "loading" }).html).toContain("Loading");
  });

  it("collapses Done and shows its count", () => {
    const { html } = render({
      kind: "list",
      list: { inProgress: [row("a")], done: [row("b", true)] },
    });
    expect(html).toContain("Done (1)");
    expect(html).not.toContain(">b<");
  });

  it("calls the handlers it is given", () => {
    const view = (h: ReturnType<typeof handlers>) =>
      BuildPanelView({
        state: {
          kind: "list",
          list: { inProgress: [row("alpha")], done: [] },
        },
        doneOpen: false,
        ...h,
      });
    const h = handlers();
    findButton(view(h), "+ New feature")?.props.onClick?.();
    findButton(view(h), "alpha")?.props.onClick?.();
    expect(h.onNewFeature).toHaveBeenCalledTimes(1);
    expect(h.onOpen).toHaveBeenCalledWith("alpha");

    const g = handlers();
    findButton(
      BuildPanelView({ state: { kind: "notRepo" }, doneOpen: false, ...g }),
      "Open repo",
    )?.props.onClick?.();
    expect(g.onOpenRepo).toHaveBeenCalledTimes(1);
  });
});
