import { describe, expect, it } from "vitest";
import { buildRows } from "./buildList";

describe("buildRows", () => {
  it("sorts by name and marks the focused tab's Feature", () => {
    expect(buildRows(["b-two", "a-one", "c"], "b-two")).toEqual([
      { feature: "a-one", active: false },
      { feature: "b-two", active: true },
      { feature: "c", active: false },
    ]);
  });
  it("marks none when no Feature tab is focused", () => {
    expect(buildRows(["x"], null)).toEqual([{ feature: "x", active: false }]);
  });
});
