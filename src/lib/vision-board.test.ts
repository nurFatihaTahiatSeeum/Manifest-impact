import { describe, expect, it } from "vitest";
import { connectInspirations, strokePath } from "./vision-board";
import type { VisionBoardState } from "./impact-store";

const board: VisionBoardState = { nodes: ["a", "b"].map((id) => ({ id, position: { x: 0, y: 0 }, data: { title: id, text: "Full story", tone: "sky" } })), edges: [], strokes: [{ id: "ink", points: [[0, 0], [40, 40]], tone: "coral" }] };
describe("vision connections", () => {
  it("connects two selected inspirations without changing their stories or drawings", () => {
    const result = connectInspirations(board, "a", "b", "link");
    expect(result.edges).toEqual([{ id: "link", source: "a", target: "b" }]);
    expect(result.nodes).toEqual(board.nodes);
    expect(result.strokes).toEqual(board.strokes);
  });
  it("does not connect a tile to itself", () => { expect(connectInspirations(board, "a", "a", "link")).toBe(board); });
  it("does not duplicate a connection", () => {
    const linked = connectInspirations(board, "a", "b", "link");
    expect(connectInspirations(linked, "a", "b", "again").edges).toHaveLength(1);
  });
  it("does not connect a missing tile", () => { expect(connectInspirations(board, "a", "missing", "link")).toBe(board); });
  it("creates pen geometry from points", () => { expect(strokePath([[0, 0], [40, 30], [60, 0]])).toMatch(/^M .+ Z$/); expect(strokePath([])).toBe(""); });
});