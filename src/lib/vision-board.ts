import { getStroke } from "perfect-freehand";
import type { VisionBoardState } from "./impact-store";

export function connectInspirations(board: VisionBoardState, source: string, target: string, id: string): VisionBoardState {
  if (source === target || !board.nodes.some((n) => n.id === source) || !board.nodes.some((n) => n.id === target)) return board;
  if (board.edges.some((e) => e.source === source && e.target === target)) return board;
  return { ...board, edges: [...board.edges, { id, source, target }] };
}

export function strokePath(points: number[][]): string {
  const outline = getStroke(points, { size: 5, thinning: 0.3, smoothing: 0.6, streamline: 0.4, simulatePressure: true });
  if (!outline.length) return "";
  return `${outline.map((point, i) => `${i ? "L" : "M"} ${point[0]} ${point[1]}`).join(" ")} Z`;
}