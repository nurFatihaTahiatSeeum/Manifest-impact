import { useCallback, useEffect, useState } from "react";
import { Background, Controls, Handle, Position, ReactFlow, addEdge, applyNodeChanges, applyEdgeChanges, type Node, type NodeProps, type Connection, type NodeChange, type EdgeChange } from "@xyflow/react";
import { ImagePlus, Pencil, Plus, Trash2, X } from "lucide-react";
import { Tap, inputCls } from "./ui";
import { type ImpactState, type VisionTile, type VisionBoardState, uid } from "@/lib/impact-store";
import { shrinkPhoto } from "@/lib/journal";

type Set = (f: (s: ImpactState) => ImpactState) => void;
type TileNode = Node<VisionTile["data"], "vision">;
const EMPTY: VisionBoardState = { nodes: [], edges: [] };
const TONES = { primary: "bg-primary text-primary-foreground", accent: "bg-accent text-accent-foreground", sky: "bg-sky text-primary-foreground", coral: "bg-coral text-primary-foreground" };
function Tile({ data, selected }: NodeProps<TileNode>) {
  return <article className={`w-52 overflow-hidden rounded-lg border-2 ${selected ? "border-ring" : "border-border"} ${TONES[data.tone]}`}>
    <Handle type="target" position={Position.Left} />
    {data.photo && <img src={data.photo} alt={data.title} className="pointer-events-none h-32 w-full object-cover" />}
    <div className="p-4"><h3 className="break-words text-base font-extrabold">{data.title}</h3>{data.text && <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed opacity-85">{data.text}</p>}</div>
    <Handle type="source" position={Position.Right} />
  </article>;
}
const nodeTypes = { vision: Tile };

export function VisionBoard({ s, set }: { s: ImpactState; set: Set }) {
  const board = s.visionBoard ?? EMPTY;
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState<VisionTile["data"]>({ title: "", text: "", tone: "sky" });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const changeNodes = useCallback((changes: NodeChange<TileNode>[]) => {
    set((state) => { const current = state.visionBoard ?? EMPTY; return { ...state, visionBoard: { ...current, nodes: applyNodeChanges(changes, current.nodes.map((node) => ({ ...node, type: "vision" as const }))) } }; });
  }, [set]);
  const changeEdges = useCallback((changes: EdgeChange[]) => {
    set((state) => { const current = state.visionBoard ?? EMPTY; return { ...state, visionBoard: { ...current, edges: applyEdgeChanges(changes, current.edges) } }; });
  }, [set]);
  const connect = useCallback((connection: Connection) => {
    set((state) => { const current = state.visionBoard ?? EMPTY; return { ...state, visionBoard: { ...current, edges: addEdge(connection, current.edges) } }; });
  }, [set]);
  const start = (node?: VisionTile) => {
    setDraft(node?.data ?? { title: "", text: "", tone: "sky" }); setEditId(node?.id ?? null); setError(""); setEditing(true);
  };
  const save = () => {
    if (!draft.title.trim() || uploading) return;
    set((state) => {
      const current = state.visionBoard ?? EMPTY;
      const data = { ...draft, title: draft.title.trim(), text: draft.text.trim() };
      const nodes = editId ? current.nodes.map((node) => node.id === editId ? { ...node, data } : node)
        : [...current.nodes, { id: uid(), position: { x: (current.nodes.length % 2) * 255 + 35, y: Math.floor(current.nodes.length / 2) * 280 + 35 }, data }];
      return { ...state, visionBoard: { ...current, nodes } };
    });
    setEditing(false);
  };
  useEffect(() => {
    if (!editing) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setEditing(false); };
    window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close);
  }, [editing]);
  return <section className="space-y-3">
    <div className="flex items-center justify-between gap-2">
      <p className="font-mono text-xs text-muted-foreground">{board.nodes.length} inspirations</p>
      <div className="flex gap-2">
        {selected && <>
          <Tap v="soft" aria-label="Edit selected inspiration" title="Edit selected inspiration" className="p-2.5" onClick={() => { const node = board.nodes.find((n) => n.id === selected); if (node) start(node); }}><Pencil className="h-4 w-4" /></Tap>
          <Tap v="ghost" aria-label="Delete selected inspiration" title="Delete selected inspiration" className="p-2.5" onClick={() => {
            if (!window.confirm("Delete this inspiration and its connections?")) return;
            set((state) => { const current = state.visionBoard ?? EMPTY; return { ...state, visionBoard: { nodes: current.nodes.filter((n) => n.id !== selected), edges: current.edges.filter((e) => e.source !== selected && e.target !== selected) } }; }); setSelected(null);
          }}><Trash2 className="h-4 w-4" /></Tap>
        </>}
        <Tap onClick={() => start()}><Plus className="h-4 w-4" /> Inspiration</Tap>
      </div>
    </div>
    <div className="vision-canvas relative h-[560px] w-full overflow-hidden rounded-lg border border-border bg-secondary/30">
      <ReactFlow<TileNode> nodes={board.nodes.map((node) => ({ ...node, type: "vision", selected: node.id === selected }))} edges={board.edges} nodeTypes={nodeTypes}
        onNodesChange={changeNodes} onEdgesChange={changeEdges} onConnect={connect} onNodeClick={(_, node) => setSelected(node.id)} onNodeDoubleClick={(_, node) => start(node)} onPaneClick={() => setSelected(null)}
        fitView minZoom={0.3} maxZoom={2} deleteKeyCode={null} colorMode="dark" proOptions={{ hideAttribution: true }}>
        <Background gap={24} size={1} />
        <Controls position="top-left" showInteractive={false} />
      </ReactFlow>
      {!board.nodes.length && <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center"><ImagePlus className="h-10 w-10 text-sky" /><h3 className="text-xl font-bold">The life you’re building</h3><p className="text-sm text-muted-foreground">Dreams, places, people, possibilities.</p><Tap className="pointer-events-auto mt-2" onClick={() => start()}><Plus className="h-4 w-4" /> First inspiration</Tap></div>}
    </div>
    {editing && <div role="dialog" aria-modal="true" aria-label={editId ? "Edit inspiration" : "New inspiration"} className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-background/85 p-4 backdrop-blur-md" onClick={() => setEditing(false)}>
      <form className="my-auto w-full max-w-md space-y-4 rounded-2xl border border-border bg-popover p-5" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="flex items-center justify-between"><h3 className="text-xl font-bold">{editId ? "Edit inspiration" : "New inspiration"}</h3><Tap type="button" v="ghost" aria-label="Close inspiration" className="p-2" onClick={() => setEditing(false)}><X className="h-4 w-4" /></Tap></div>
        <input autoFocus aria-label="Inspiration title" className={inputCls} placeholder="A dream worth chasing" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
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