import React, { useState } from "react";
import {
  DndContext,
  useDraggable,
  useDroppable
} from "@dnd-kit/core";

// Item arrastável
function DraggableItem({ id, children }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id });

  const style = {
    padding: "8px",
    margin: "4px",
    background: "lightblue",
    border: "1px solid #333",
    borderRadius: "4px",
    cursor: "grab",
    transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : ""
  };

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      {children}
    </div>
  );
}

// Área onde pode soltar
function DroppableBox({ id, children }) {
  const { isOver, setNodeRef } = useDroppable({ id });

  const style = {
    minHeight: "150px",
    width: "200px",
    margin: "10px",
    padding: "10px",
    border: "2px dashed gray",
    background: isOver ? "#e0ffe0" : "#f9f9f9"
  };

  return (
    <div ref={setNodeRef} style={style}>
      {children}
    </div>
  );
}

export default function App() {
  const [sourceItems, setSourceItems] = useState(["Item 1", "Item 2", "Item 3"]);
  const [targetItems, setTargetItems] = useState([]);

  function handleDragEnd(event) {
    const { over, active } = event;

    if (!over) return; // não soltou em lugar válido

    if (over.id === "source" && targetItems.includes(active.id)) {
      // mover de destino → origem
      setTargetItems((items) => items.filter((item) => item !== active.id));
      setSourceItems((items) => [...items, active.id]);
    }

    if (over.id === "target" && sourceItems.includes(active.id)) {
      // mover de origem → destino
      setSourceItems((items) => items.filter((item) => item !== active.id));
      setTargetItems((items) => [...items, active.id]);
    }
  }

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div style={{ display: "flex", gap: "20px" }}>
        <DroppableBox id="source">
          <h4>Origem</h4>
          {sourceItems.map((item) => (
            <DraggableItem key={item} id={item}>
              {item}
            </DraggableItem>
          ))}
        </DroppableBox>

        <DroppableBox id="target">
          <h4>Destino</h4>
          {targetItems.map((item) => (
            <DraggableItem key={item} id={item}>
              {item}
            </DraggableItem>
          ))}
        </DroppableBox>
      </div>
    </DndContext>
  );
}