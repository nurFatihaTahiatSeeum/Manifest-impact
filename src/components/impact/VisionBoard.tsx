import { useCallback, useEffect, useRef, useState } from "react";
import { Background, Controls, Handle, Position, ReactFlow, ReactFlowProvider, ViewportPortal, useReactFlow, ConnectionMode, addEdge, applyNodeChanges, applyEdgeChanges, type Node, type NodeProps, type Connection, type NodeChange, type EdgeChange } from "@xyflow/react";
import { ImagePlus, Pencil, Plus, Trash2, X, MousePointer2, Link2, Undo2, BookOpen } from "lucide-react";
import { Tap, inputCls } from "./ui";
import { type ImpactState, type VisionTile, type VisionBoardState, type VisionStroke, uid } from "@/lib/impact-store";
import { shrinkPhoto } from "@/lib/journal";
import { connectInspirations, strokePath } from "@/lib/vision-board";

type Set = (f: (s: ImpactState) => ImpactState) => void;
type TileNode = Node<VisionTile["data"] & { open: () => void; edit?: () => void }, "vision">;
const EMPTY: VisionBoardState = { nodes: [], edges: [], strokes: [] };
const TONES = { primary: "bg-primary text-primary-foreground", accent: "bg-accent text-accent-foreground", sky: "bg-sky text-tone-foreground", coral: "bg-coral text-tone-foreground" };
function Tile({ data, selected }: NodeProps<TileNode>) {
  return <article className={`w-52 overflow-hidden rounded-lg border-2 ${selected ? "border-ring" : "border-border"} ${TONES[data.tone]}`}>
    <Handle type="target" position={Position.Left} />
    {data.photo && <img src={data.photo} alt={data.title} className="pointer-events-none h-28 w-full object-cover" />}
    <div className="p-4"><h3 className="line-clamp-2 break-words text-base font-extrabold">{data.title}</h3>{data.doneBy && <p className="mt-1 font-mono text-[11px] opacity-80">Will be done by {new Date(`${data.doneBy}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p>}{data.text && <p className="mt-2 line-clamp-2 break-words text-xs leading-relaxed opacity-85">{data.text}</p>}
      <div className="mt-3 flex gap-2"><Tap v="ghost" aria-label={`Read ${data.title}`} className="nodrag nopan border-current/20 px-2 py-1 text-xs" onClick={(e) => { e.stopPropagation(); data.open(); }}><BookOpen className="h-3 w-3" /> Read</Tap><Tap v="ghost" aria-label={`Edit inspiration ${data.title}`} title="Edit inspiration" className="nodrag nopan border-current/20 p-1.5" onClick={(e) => { e.stopPropagation(); data.edit?.(); }}><Pencil className="h-3.5 w-3.5" /></Tap></div>
    </div>
    <Handle type="source" position={Position.Right} />
  </article>;
}
const nodeTypes = { vision: Tile };

function Board({ s, set }: { s: ImpactState; set: Set }) {
  const board = s.visionBoard ?? EMPTY;
  const flow = useReactFlow<TileNode>();
  const [selected, setSelected] = useState<string | null>(null);
  const [mode, setMode] = useState<"move" | "connect" | "draw">("move");
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  const [reading, setReading] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState<VisionTile["data"]>({ title: "", text: "", tone: "sky" });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [inkTone, setInkTone] = useState<VisionStroke["tone"]>("sky");
  const [ink, setInk] = useState<number[][]>([]);
  const points = useRef<number[][]>([]);
  const canvas = useRef<HTMLDivElement>(null);
  const [measurements, setMeasurements] = useState<Record<string, { width: number; height: number }>>({});
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let timer: ReturnType<typeof setTimeout>;
    const observer = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => flow.fitView({ padding: 0.3, maxZoom: 1.3 }), 150); });
    observer.observe(element);
    return () => { observer.disconnect(); clearTimeout(timer); };
  }, [flow]);
  const reader = board.nodes.find((n) => n.id === reading);
  const changeNodes = useCallback((changes: NodeChange<TileNode>[]) => {
    const sizes = changes.filter((change) => change.type === "dimensions");
    if (sizes.length) setMeasurements((current) => { const next = { ...current }; for (const change of sizes) { if (change.dimensions) next[change.id] = change.dimensions; } return next; });
    const persisted = changes.filter((change) => change.type !== "dimensions" && change.type !== "select");
    if (!persisted.length) return;
    set((state) => { const current = state.visionBoard ?? EMPTY; const nodes = applyNodeChanges<TileNode>(persisted, current.nodes.map((node) => ({ ...node, type: "vision" as const, data: { ...node.data, open: () => {} } }))).map(({ id, position, data }) => { const { open: _open, edit: _edit, ...content } = data; return { id, position, data: content }; }); return { ...state, visionBoard: { ...current, nodes } }; });
  }, [set]);
  const changeEdges = useCallback((changes: EdgeChange[]) => {
    set((state) => { const current = state.visionBoard ?? EMPTY; return { ...state, visionBoard: { ...current, edges: applyEdgeChanges(changes, current.edges) } }; });
  }, [set]);
  const connect = useCallback((connection: Connection) => {
    set((state) => { const current = state.visionBoard ?? EMPTY; return { ...state, visionBoard: { ...current, edges: addEdge(connection, current.edges) } }; });
  }, [set]);
  const start = (node?: VisionTile) => {
    setDraft(node?.data ?? { title: "", text: "", tone: "sky" }); setEditId(node?.id ?? null); setError(""); setReading(null); setEditing(true);
  };
  const save = () => {
    if (!draft.title.trim() || uploading) return;
    set((state) => {
      const current = state.visionBoard ?? EMPTY;
      const data = { ...draft, title: draft.title.trim(), text: draft.text.trim() };
      const nodes = editId ? current.nodes.map((node) => node.id === editId ? { ...node, data } : node)
        : [...current.nodes, { id: uid(), position: { x: (current.nodes.length % 3) * 270 + 35, y: Math.floor(current.nodes.length / 3) * 285 + 35 }, data }];
      return { ...state, visionBoard: { ...current, nodes } };
    });
    setEditing(false);
    if (!editId) setTimeout(() => flow.fitView({ padding: 0.25, duration: 250 }), 100);
  };
  const remove = () => {
    if (!selected || !window.confirm("Delete this inspiration and its connections?")) return;
    set((state) => { const current = state.visionBoard ?? EMPTY; return { ...state, visionBoard: { ...current, nodes: current.nodes.filter((n) => n.id !== selected), edges: current.edges.filter((e) => e.source !== selected && e.target !== selected) } }; }); setSelected(null); setLinkFrom(null);
  };
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") { setEditing(false); setReading(null); setMode("move"); setLinkFrom(null); } };
    window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close);
  }, []);
  const finishInk = () => {
    const finished = points.current;
    if (finished.length > 1) set((state) => { const current = state.visionBoard ?? EMPTY; return { ...state, visionBoard: { ...current, strokes: [...(current.strokes ?? []), { id: uid(), points: finished, tone: inkTone }] } }; });
    points.current = []; setInk([]);
  };
  return <section className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p aria-live="polite" className="font-mono text-xs text-muted-foreground">{mode === "connect" ? (linkFrom ? "Choose destination" : "Choose starting inspiration") : `${board.nodes.length} inspiration${board.nodes.length === 1 ? "" : "s"} · ${board.edges.length} connection${board.edges.length === 1 ? "" : "s"}`}</p>
      <div className="flex gap-2">
        {selected && <>
          <Tap v="soft" aria-label="Edit selected inspiration" title="Edit selected inspiration" className="p-2.5" onClick={() => { const node = board.nodes.find((n) => n.id === selected); if (node) start(node); }}><Pencil className="h-4 w-4" /></Tap>
          <Tap v="ghost" aria-label="Delete selected inspiration" title="Delete selected inspiration" className="p-2.5" onClick={remove}><Trash2 className="h-4 w-4" /></Tap>
        </>}
        <Tap onClick={() => start()}><Plus className="h-4 w-4" /> Inspiration</Tap>
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Vision board tools">
      {([ ["move", MousePointer2, "Move"], ["connect", Link2, "Connect"], ["draw", Pencil, "Draw"] ] as const).map(([id, Icon, label]) => <Tap key={id} v={mode === id ? "lime" : "soft"} aria-label={label} title={label} aria-pressed={mode === id} className="rounded-lg px-3 py-2 text-xs" onClick={() => { setMode(id); setLinkFrom(null); }}><Icon className="h-4 w-4" /><span>{label}</span></Tap>)}
      {mode === "draw" && <>
        {(["sky", "primary", "coral"] as const).map((tone) => <Tap key={tone} v="soft" aria-label={`${tone} pen`} title={`${tone} pen`} aria-pressed={inkTone === tone} className={`h-7 w-7 rounded-full p-0 ${TONES[tone]} ${inkTone === tone ? "ring-2 ring-ring" : ""}`} onClick={() => setInkTone(tone)} />)}
        <Tap v="ghost" aria-label="Undo drawing" title="Undo drawing" disabled={!board.strokes?.length} className="p-2" onClick={() => set((state) => { const current = state.visionBoard ?? EMPTY; return { ...state, visionBoard: { ...current, strokes: (current.strokes ?? []).slice(0, -1) } }; })}><Undo2 className="h-4 w-4" /></Tap>
      </>}
      {selected && board.edges.some((e) => e.source === selected || e.target === selected) && <Tap v="ghost" aria-label="Remove selected connections" title="Remove selected connections" className="ml-auto p-2" onClick={() => set((state) => { const current = state.visionBoard ?? EMPTY; return { ...state, visionBoard: { ...current, edges: current.edges.filter((e) => e.source !== selected && e.target !== selected) } }; })}><Link2 className="h-4 w-4" /><X className="h-3 w-3" /></Tap>}
    </div>
    <div ref={canvas} className="vision-canvas relative w-full overflow-hidden rounded-lg border border-border bg-secondary/30">
      <ReactFlow<TileNode> nodes={board.nodes.map((node) => ({ ...node, measured: measurements[node.id] ?? {}, type: "vision", selected: node.id === selected || node.id === linkFrom, data: { ...node.data, open: () => setReading(node.id), edit: () => start(node) } }))} edges={board.edges} nodeTypes={nodeTypes}
        onNodesChange={changeNodes} onEdgesChange={changeEdges} onConnect={connect} onNodeClick={(_, node) => {
          setSelected(node.id);
          if (mode === "connect") {
            if (!linkFrom) setLinkFrom(node.id);
            else { set((state) => ({ ...state, visionBoard: connectInspirations(state.visionBoard ?? EMPTY, linkFrom, node.id, uid()) })); setLinkFrom(null); }
          }
        }} onNodeDoubleClick={(_, node) => { if (mode === "move") setReading(node.id); }} onPaneClick={() => { setSelected(null); setLinkFrom(null); }}
        nodesDraggable={mode === "move"} nodesConnectable={mode !== "draw"} connectionMode={ConnectionMode.Loose} connectOnClick connectionRadius={36}
        fitView fitViewOptions={{ padding: 0.25 }} minZoom={0.3} maxZoom={2} deleteKeyCode={null} colorMode="dark" proOptions={{ hideAttribution: true }}>
        <Background gap={24} size={1} />
        <Controls position="bottom-left" showInteractive={false} />
        <ViewportPortal><svg width="1" height="1" className="vision-ink" aria-hidden="true">{board.strokes?.map((stroke) => <path key={stroke.id} d={strokePath(stroke.points)} className={`ink-${stroke.tone}`} />)}{ink.length > 0 && <path d={strokePath(ink)} className={`ink-${inkTone}`} />}</svg></ViewportPortal>
      </ReactFlow>
      {mode === "draw" && <div aria-label="Drawing canvas" className="draw-surface absolute inset-0 z-10" onPointerDown={(event) => {
        if (event.button !== 0) return; event.currentTarget.setPointerCapture(event.pointerId);
        const p = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }); points.current = [[p.x, p.y]]; setInk(points.current);
      }} onPointerMove={(event) => { if (!points.current.length) return; const p = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }); points.current = [...points.current, [p.x, p.y]]; setInk(points.current); }} onPointerUp={finishInk} onPointerCancel={() => { points.current = []; setInk([]); }} />}
      {!board.nodes.length && mode !== "draw" && <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center"><ImagePlus className="h-10 w-10 text-sky" /><h3 className="text-xl font-bold">The life you’re building</h3><p className="text-sm text-muted-foreground">Dreams, places, people, possibilities.</p><Tap className="pointer-events-auto mt-2" onClick={() => start()}><Plus className="h-4 w-4" /> First inspiration</Tap></div>}
    </div>
    {reader && <div role="dialog" aria-modal="true" aria-label={reader.data.title} className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-background/85 p-4 backdrop-blur-md" onClick={() => setReading(null)}>
      <article className={`my-auto w-full max-w-xl overflow-hidden rounded-lg ${TONES[reader.data.tone]}`} onClick={(e) => e.stopPropagation()}>
        {reader.data.photo && <img src={reader.data.photo} alt={reader.data.title} className="max-h-80 w-full object-contain" />}
        <div className="space-y-4 p-6"><div className="flex items-start justify-between gap-4"><div><h2 className="break-words text-2xl font-extrabold">{reader.data.title}</h2>{reader.data.doneBy && <p className="mt-1 font-mono text-xs opacity-80">Will be done by {new Date(`${reader.data.doneBy}T00:00:00`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}</p>}</div><Tap v="ghost" aria-label="Close inspiration story" className="shrink-0 p-2" onClick={() => setReading(null)}><X className="h-4 w-4" /></Tap></div><p className="whitespace-pre-wrap break-words leading-relaxed">{reader.data.text}</p><Tap v="soft" onClick={() => start(reader)}><Pencil className="h-4 w-4" /> Edit inspiration</Tap></div>
      </article>
    </div>}
    {editing && <div role="dialog" aria-modal="true" aria-label={editId ? "Edit inspiration" : "New inspiration"} className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-background/85 p-4 backdrop-blur-md" onClick={() => setEditing(false)}>
      <form className="my-auto w-full max-w-md space-y-4 rounded-lg border border-border bg-popover p-5" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="flex items-center justify-between"><h3 className="text-xl font-bold">{editId ? "Edit inspiration" : "New inspiration"}</h3><Tap type="button" v="ghost" aria-label="Close inspiration" className="p-2" onClick={() => setEditing(false)}><X className="h-4 w-4" /></Tap></div>
        <input autoFocus aria-label="Inspiration title" className={inputCls} placeholder="A dream worth chasing" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
        <label className="block text-xs text-muted-foreground">Will be done by (optional)<input type="date" aria-label="Will be done by" className={`${inputCls} mt-1`} value={draft.doneBy ?? ""} onChange={(e) => setDraft(({ doneBy: _d, ...rest }) => e.target.value ? { ...rest, doneBy: e.target.value } : rest)} /></label>
        <textarea aria-label="Inspiration note" className={inputCls} rows={3} placeholder="Why it matters to you…" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
        {draft.photo && <div className="relative"><img src={draft.photo} alt="Inspiration preview" className="h-36 w-full rounded-lg object-cover" /><Tap type="button" v="soft" aria-label="Remove inspiration photo" className="absolute right-2 top-2 p-2" onClick={() => setDraft(({ photo: _photo, ...rest }) => rest)}><X className="h-4 w-4" /></Tap></div>}
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border py-4 text-sm text-muted-foreground"><ImagePlus className="h-4 w-4" />{uploading ? "Adding picture…" : "Add picture"}<input aria-label="Inspiration picture" type="file" accept="image/*" hidden disabled={uploading} onChange={async (event) => {
          const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
          setUploading(true); setError("");
          try { const photo = await shrinkPhoto(file); setDraft((value) => ({ ...value, photo })); }
          catch (e) { setError(e instanceof Error ? e.message : "Couldn't open this picture."); }
          finally { setUploading(false); }
        }} /></label>
        <div className="flex gap-3" aria-label="Inspiration color">{(Object.keys(TONES) as (keyof typeof TONES)[]).map((tone) => <Tap key={tone} type="button" v="soft" title={tone} aria-label={`${tone} color`} aria-pressed={draft.tone === tone} className={`h-8 w-8 rounded-full p-0 ${TONES[tone]} ${draft.tone === tone ? "ring-2 ring-ring ring-offset-2 ring-offset-background" : ""}`} onClick={() => setDraft({ ...draft, tone })} />)}</div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Tap type="submit" className="w-full" disabled={!draft.title.trim() || uploading}>Save inspiration</Tap>
      </form>
    </div>}
  </section>;
}
export function VisionBoard(props: { s: ImpactState; set: Set }) { return <ReactFlowProvider><Board {...props} /></ReactFlowProvider>; }
