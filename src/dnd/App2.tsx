// App.tsx
import React, { useState } from "react";
import {
  DndContext,
  DragEndEvent,
  useDraggable,
  useDroppable
} from "@dnd-kit/core";

/**
 * DraggableItem - componente reutilizável para itens arrastáveis
 * id: string - identificador único do item (usado pelo dnd-kit)
 */
type DraggableItemProps = {
  id: string;
  children: React.ReactNode;
};

const DraggableItem: React.FC<DraggableItemProps> = ({ id, children }) => {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id
  });

  const style: React.CSSProperties = {
    padding: 8,
    margin: 4,
    background: "lightblue",
    border: "1px solid #333",
    borderRadius: 4,
    cursor: "grab",
    transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : undefined
  };

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      {children}
    </div>
  );
};

/**
 * DroppableBox - área que aceita drops
 * id: string - pode ser "source" ou "target"
 */
type DroppableBoxProps = {
  id: string;
  children: React.ReactNode;
  title?: string;
};

const DroppableBox: React.FC<DroppableBoxProps> = ({ id, children, title }) => {
  const { isOver, setNodeRef } = useDroppable({ id });

  const style: React.CSSProperties = {
    minHeight: 150,
    width: 220,
    margin: 10,
    padding: 10,
    border: "2px dashed gray",
    background: isOver ? "#e0ffe0" : "#f9f9f9"
  };

  return (
    <div ref={setNodeRef} style={style}>
      {title && <h4 style={{ margin: "0 0 8px 0" }}>{title}</h4>}
      {children}
    </div>
  );
};

export default function App(): JSX.Element {
  // Usando strings únicas como ids (p.ex. "item-1", "item-A")
  const [sourceItems, setSourceItems] = useState<string[]>([
    "item-1",
    "item-2",
    "item-3"
  ]);
  const [targetItems, setTargetItems] = useState<string[]>([
    "item-A",
    "item-B"
  ]);

  function handleDragEnd(event: DragEndEvent) {
    const { over, active } = event;
    // se não soltou em lugar válido, nada acontece
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    const allItems = [...sourceItems, ...targetItems];

    // SWAP: se o over.id é um dos itens existentes, trocamos posição entre active e over
    if (allItems.includes(overId)) {
      swapItems(activeId, overId);
      return;
    }

    // DROP em caixa vazia: mover de uma lista para a outra dependendo do destino
    // mover para source
    if (overId === "source" && targetItems.includes(activeId)) {
      setTargetItems((items) => items.filter((i) => i !== activeId));
      setSourceItems((items) => [...items, activeId]);
      return;
    }

    // mover para target
    if (overId === "target" && sourceItems.includes(activeId)) {
      setSourceItems((items) => items.filter((i) => i !== activeId));
      setTargetItems((items) => [...items, activeId]);
      return;
    }
  }

  // Função que faz swap de posições quando ambos os itens estão na mesma lista
  function swapItems(id1: string, id2: string) {
    const swapInList = (list: string[]) => {
      if (list.includes(id1) && list.includes(id2)) {
        const newList = [...list];
        const i1 = newList.indexOf(id1);
        const i2 = newList.indexOf(id2);
        [newList[i1], newList[i2]] = [newList[i2], newList[i1]];
        return newList;
      }
      return list;
    };

    setSourceItems((list) => swapInList(list));
    setTargetItems((list) => swapInList(list));
  }

  // Helper para mostrar nomes mais amigáveis (opcional)
  const labelFor = (id: string) => {
    // se quiser transformar "item-1" em "Item 1"
    const m = id.match(/-(.+)$/);
    return m ? `Item ${m[1]}` : id;
  };

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div style={{ display: "flex", gap: 20, padding: 20 }}>
        <DroppableBox id="source" title="Origem">
          {sourceItems.map((itemId) => (
            <DraggableItem key={itemId} id={itemId}>
              {labelFor(itemId)}
            </DraggableItem>
          ))}
        </DroppableBox>

        <DroppableBox id="target" title="Destino">
          {targetItems.map((itemId) => (
            <DraggableItem key={itemId} id={itemId}>
              {labelFor(itemId)}
            </DraggableItem>
          ))}
        </DroppableBox>
      </div>
    </DndContext>
  );
}