import React, { useState } from "react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverEvent,
  closestCorners,
  useDroppable,
  useDraggable,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// -------- Types --------
type Item = { id: string; label: string };
type BoxId = "fonte" | "filtro" | "linha" | "coluna" | "valores";
type State = Record<BoxId, Item[]>;
type DropIndicator = { overId: string | null; pos: "above" | "below" | null };

const CONTAINERS: BoxId[] = ["fonte", "filtro", "linha", "coluna", "valores"];
const isContainerId = (id: string): id is BoxId => (CONTAINERS as string[]).includes(id);
const REORDERABLE: Exclude<BoxId, "coluna">[] = ["filtro", "linha", "valores"]; // FONTE NÃO é reordenável

// -------- Initial data --------
const initialState: State = {
  fonte: [
    { id: "a", label: "Campo A" },
    { id: "b", label: "Campo B" },
    { id: "c", label: "Campo C" },
    { id: "d", label: "Campo D" },
    { id: "e", label: "Campo E" },
    { id: "f", label: "Campo F" },
    { id: "g", label: "Campo G" },
  ],
  filtro: [],
  linha: [],
  coluna: [],
  valores: [],
};

export default function AppDnd() {
  const [state, setState] = useState<State>(initialState);
  const [indicator, setIndicator] = useState<DropIndicator>({ overId: null, pos: null });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 2 } })
  );

  // ---- helpers ----
  const findBoxOfItemId = (id: string): BoxId | null => {
    for (const box of CONTAINERS) {
      if (state[box].some((x) => x.id === id)) return box;
    }
    return null;
  };

  const insertAt = (arr: Item[], item: Item, index?: number) => {
    const copy = [...arr];
    const idx = index === undefined ? copy.length : Math.max(0, Math.min(index, copy.length));
    copy.splice(idx, 0, item);
    return copy;
  };

  const moveTo = (from: BoxId, to: BoxId, id: string, insertIndex?: number) => {
    if (from === to) return;
    setState((prev) => {
      const item = prev[from].find((x) => x.id === id);
      if (!item) return prev;
      const next: State = { ...prev };
      next[from] = next[from].filter((x) => x.id !== id);

      if (to === "coluna") {
        // Replace: se já existir algo em coluna, devolve pra Fonte
        const old = next.coluna[0];
        next.coluna = [item];
        if (old && !next.fonte.some((x) => x.id === old.id)) {
          next.fonte = [...next.fonte, old];
        }
        return next;
      }

      next[to] = insertAt(next[to], item, insertIndex);
      return next;
    });
  };

  const reorderWithin = (
    box: (typeof REORDERABLE)[number],
    activeId: string,
    overId: string,
    pos: "above" | "below"
  ) => {
    setState((prev) => {
      const list = [...prev[box]];
      const oldIndex = list.findIndex((x) => x.id === activeId);
      const overIndex = list.findIndex((x) => x.id === overId);
      if (oldIndex < 0 || overIndex < 0) return prev;

      // Índice alvo antes de remover o ativo
      const targetPre = overIndex + (pos === "below" ? 1 : 0);
      // Ajuste porque ao remover o ativo, os índices mudam se oldIndex < targetPre
      const target = oldIndex < targetPre ? targetPre - 1 : targetPre;

      const [it] = list.splice(oldIndex, 1);
      const clamped = Math.max(0, Math.min(target, list.length));
      list.splice(clamped, 0, it);
      return { ...prev, [box]: list };
    });
  };

  // ---- DnD handlers ----
  const onDragOver = (e: DragOverEvent) => {
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!overId) {
      setIndicator({ overId: null, pos: null });
      return;
    }

    // Só mostramos indicador quando o alvo é ITEM e o box é reordenável
    if (!isContainerId(overId)) {
      const targetBox = findBoxOfItemId(overId);
      if (targetBox && (REORDERABLE as string[]).includes(targetBox)) {
        const aRect = e.active.rect.current.translated ?? e.active.rect.current.initial;
        const activeCenter = aRect.top + aRect.height / 2;
        const overCenter = e.over!.rect.top + e.over!.rect.height / 2;
        setIndicator({ overId, pos: activeCenter < overCenter ? "above" : "below" });
        return;
      }
    }

    setIndicator({ overId: null, pos: null });
  };

  const onDragEnd = (e: DragEndEvent) => {
    const activeId = e.active?.id ? String(e.active.id) : null;
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!activeId || !overId) {
      setIndicator({ overId: null, pos: null });
      return;
    }

    const fromBox = findBoxOfItemId(activeId);
    const toBox: BoxId | null = isContainerId(overId)
      ? (overId as BoxId)
      : findBoxOfItemId(overId);
    if (!fromBox || !toBox) {
      setIndicator({ overId: null, pos: null });
      return;
    }

    // BLOQUEIO: FONTE não reordena — drag dentro da fonte não faz nada
    if (fromBox === "fonte" && toBox === "fonte") {
      setIndicator({ overId: null, pos: null });
      return;
    }

    // Recalcula pos no fim (precisão)
    let pos: "above" | "below" | null = null;
    if (!isContainerId(overId)) {
      const aRect = e.active.rect.current.translated ?? e.active.rect.current.initial;
      const activeCenter = aRect.top + aRect.height / 2;
      const overCenter = e.over!.rect.top + e.over!.rect.height / 2;
      pos = activeCenter < overCenter ? "above" : "below";
    }

    // Reordenar dentro do mesmo box (apenas reordenáveis)
    if (fromBox === toBox && !isContainerId(overId) && (REORDERABLE as string[]).includes(toBox)) {
      reorderWithin(toBox as (typeof REORDERABLE)[number], activeId, overId, (pos ?? "above"));
      setIndicator({ overId: null, pos: null });
      return;
    }

    // Movimento para a FONTE: sempre insere no fim e NÃO reordena
    if (toBox === "fonte") {
      if (fromBox === "fonte") {
        setIndicator({ overId: null, pos: null });
        return;
      }
      moveTo(fromBox, toBox, activeId, state.fonte.length);
      setIndicator({ overId: null, pos: null });
      return;
    }

    // Movimento entre boxes (destino reordenável ou coluna)
    let insertIndex: number | undefined = undefined;
    if (!isContainerId(overId)) {
      const overList = state[toBox];
      const overIdx = overList.findIndex((x) => x.id === overId);
      const targetPre = overIdx + ((pos ?? "above") === "below" ? 1 : 0);
      insertIndex = Math.max(0, Math.min(targetPre, overList.length));
    } else {
      insertIndex = state[toBox].length; // fim do container
    }

    moveTo(fromBox, toBox, activeId, insertIndex);
    setIndicator({ overId: null, pos: null });
  };

  const handleRemove = (box: BoxId, id: string) => {
    setState((prev) => {
      const item = prev[box].find((x) => x.id === id);
      if (!item) return prev;
      const next: State = { ...prev, [box]: prev[box].filter((x) => x.id !== id) };
      if (!next.fonte.some((x) => x.id === id)) next.fonte = [...next.fonte, item];
      return next;
    });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
    >
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 p-6">
        {/* Fonte: NÃO ordenável, aceita drop de volta apenas no fim */}
        <FonteBox items={state.fonte} />

        {/* Boxes verticais ordenáveis */}
        <DroppableBox id="filtro" title="Filtro" items={state.filtro} onRemove={handleRemove} indicator={indicator} />
        <DroppableBox id="linha" title="Linha" items={state.linha} onRemove={handleRemove} indicator={indicator} />

        {/* Coluna: máx 1 (replace) */}
        <ColunaBox items={state.coluna} onRemove={handleRemove} />

        <DroppableBox id="valores" title="Valores" items={state.valores} onRemove={handleRemove} indicator={indicator} />
      </div>

      {/* Debug */}
      <Debug state={state} />
    </DndContext>
  );
}

// -------- Fonte (não ordenável) --------
function FonteBox({ items }: { items: Item[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: "fonte" }); // aceita drop de volta, mas sem ordenar
  return (
    <div ref={setNodeRef} className={`bg-white rounded-2xl shadow-sm p-4 border ${isOver ? "border-blue-400" : "border-gray-200"}`}>
      <h2 className="font-medium mb-2">Fonte</h2>
      <ul className="flex flex-col gap-2">
        {items.map((it) => (
          <DraggableSourceItem key={it.id} id={it.id} label={it.label} />
        ))}
        {items.length === 0 && <li className="text-sm text-gray-400 italic">(sem itens)</li>}
      </ul>
    </div>
  );
}

function DraggableSourceItem({ id, label }: { id: string; label: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useDraggable({ id });
  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.7 : 1,
  };
  return (
    <li
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between gap-2 border border-gray-200 rounded-lg px-3 py-2 bg-white cursor-grab select-none"
      {...attributes}
      {...listeners}
    >
      <span className="truncate">{label}</span>
      <span className="text-xs text-gray-400">arraste →</span>
    </li>
  );
}

// -------- Boxes multi (vertical + indicador + remover) --------
function DroppableBox({
  id,
  title,
  items,
  indicator,
  onRemove,
}: {
  id: Exclude<BoxId, "fonte" | "coluna">;
  title: string;
  items: Item[];
  indicator: DropIndicator;
  onRemove: (box: BoxId, id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={`bg-white rounded-2xl shadow-sm p-4 border ${isOver ? "border-blue-400" : "border-gray-200"}`}>
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-medium">{title}</h2>
        <span className="text-xs text-gray-400">{items.length}</span>
      </div>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-col gap-2 min-h-[48px]">
          {items.map((it) => (
            <SortableItem
              key={it.id}
              id={it.id}
              boxId={id}
              label={it.label}
              indicator={indicator}
              onRemove={onRemove}
            />
          ))}
          {items.length === 0 && (
            <li className="text-gray-400 text-sm italic">solte itens aqui…</li>
          )}
        </ul>
      </SortableContext>
    </div>
  );
}

function SortableItem({
  id,
  boxId,
  label,
  indicator,
  onRemove,
}: {
  id: string;
  boxId: Exclude<BoxId, "fonte">;
  label: string;
  indicator: DropIndicator;
  onRemove: (box: BoxId, id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };
  const showAbove = indicator.overId === id && indicator.pos === "above";
  const showBelow = indicator.overId === id && indicator.pos === "below";
  return (
    <li
      ref={setNodeRef}
      style={style}
      className="relative flex items-center justify-between gap-2 border border-gray-200 rounded-lg px-3 py-2 bg-white cursor-grab select-none"
      {...attributes}
      {...listeners}
    >
      {showAbove && (
        <div className="absolute -top-1 left-2 right-2 h-0.5 bg-blue-500 rounded-full" />
      )}
      {showBelow && (
        <div className="absolute -bottom-1 left-2 right-2 h-0.5 bg-blue-500 rounded-full" />
      )}
      <span className="truncate">{label}</span>
      <button
        className="text-xs px-2 py-1 border rounded hover:bg-gray-50"
        onClick={() => onRemove(boxId, id)}
        title="Remover (voltar para Fonte)"
      >
        remover
      </button>
    </li>
  );
}

// -------- Coluna (máx 1 + replace) --------
function ColunaBox({ items, onRemove }: { items: Item[]; onRemove: (box: BoxId, id: string) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: "coluna" });
  return (
    <div ref={setNodeRef} className={`bg-white rounded-2xl shadow-sm p-4 border ${isOver ? "border-blue-400" : "border-gray-200"}`}>
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-medium">Coluna (1 & replace)</h2>
        <span className="text-xs text-gray-400">{items.length}/1</span>
      </div>
      <ul className="flex flex-col gap-2 min-h-[48px]">
        {items.length === 0 && (
          <li className="text-sm text-gray-400 italic">solte um item aqui…</li>
        )}
        {items.map((it) => (
          <ColunaItem key={it.id} id={it.id} label={it.label} onRemove={onRemove} />
        ))}
      </ul>
    </div>
  );
}

function ColunaItem({ id, label, onRemove }: { id: string; label: string; onRemove: (box: BoxId, id: string) => void }) {
  // Permite arrastar pra fora (ex.: devolver ao fonte ou mover para outros boxes)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useDraggable({ id });
  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };
  return (
    <li
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between gap-2 border border-gray-200 rounded-lg px-3 py-2 bg-white cursor-grab select-none"
      {...attributes}
      {...listeners}
    >
      <span className="truncate">{label}</span>
      <button
        className="text-xs px-2 py-1 border rounded hover:bg-gray-50"
        onClick={() => onRemove("coluna", id)}
        title="Remover (voltar para Fonte)"
      >
        remover
      </button>
    </li>
  );
}

// -------- Debug --------
function Debug({ state }: { state: State }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-4 border border-gray-200 mx-6 mb-6">
      <h3 className="font-medium mb-2">Debug</h3>
      <pre className="text-xs whitespace-pre-wrap">{JSON.stringify(state, null, 2)}</pre>
    </div>
  );
}
