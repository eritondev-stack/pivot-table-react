import type { ParentConfig } from "@formkit/drag-and-drop";
import { useDragAndDrop } from "@formkit/drag-and-drop/react";
import './global.css'
import { useState } from "react";
import {  animations } from "@formkit/drag-and-drop";



export default function Example() {
  const [dragStyle, setDragStyle] = useState(false)
  const [source, items1] = useDragAndDrop<HTMLUListElement, string>(
    ["dungeon_master.exe", "map_1.dat", "map_2.dat", "character1.txt", "character2.txt", "shell32.dll", "README.txt",],
    {
      onTransfer(data) {
        if(data.targetParent.el.id == "source"){
          setDragStyle(true)
        }else{
          setDragStyle(false)
        }
      },
      onDragend: (data) => {
        setDragStyle(false)
      },
      draggingClass: '!bg-red-500 text-white',
      dragPlaceholderClass: 'bg-yellow-100',
      dropSwapConfig: {
        shouldSwap: () => false
      },
      group: "geral",  
      sortable: false,
      draggable: (el) => {
        return el.id !== "no-drag";
      },
      plugins: [animations()]
    },
  );

  const config1: Partial<ParentConfig<string>> = {};
  config1.sortable = false
  config1.accepts = (_parent, lastParent) => {
    if (lastParent.el === target2.current) {
      return false;
    }
    return items2.length < 3;
  };
  config1.handleNodeDragover = (data,state) =>{
    console.log(data.targetData.node.el.innerText)
  }
  config1.group = "geral"
  config1.onDragend = () => setDragStyle(false)
  config1.plugins = [animations()]
  config1.onTransfer = (data) =>{
  }


  const config2: Partial<ParentConfig<string>> = {};
  config2.accepts = (_parent, lastParent) => {
    if (lastParent.el === target1.current) {
      return false;
    }
    return items3.length < 5;
  };
  config2.group = "geral"
  config2.onDragend = () => setDragStyle(false)
  config2.plugins =  [animations()]


  const [target1, items2] = useDragAndDrop<HTMLUListElement, string>(["knight.bmp", "dragon.bmp"], config1);
  const [target2, items3] = useDragAndDrop<HTMLUListElement, string>(["brick.bmp", "moss.bmp"], config2);

  return (
    <div className="w-screen h-screen bg-gray-100 flex flex-row justify-center items-center">
      <div className="flex flex-row shadow-md">    
        <div className="bg-sky-200 p-2">
        Fonte
          <ul id="source" className={`p-5 min-w-48 ${dragStyle ? 'border-2 border-lime-300' : ''}`} ref={source}>
            {items1.map((item) => (
              <li className="mb-0.5 px-2 rounded-md bg-gray-100" key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div id="target1" className="bg-sky-300 p-2">
          {items2.length}/3
          <ul className="p-5 min-w-48" ref={target1}>
            {items2.map((item) => (
              <li className="mb-0.5 px-2 rounded-md bg-gray-100" key={item}>{item}</li>
            ))}
          </ul>
        </div>
        
        <div id="target2" className="bg-sky-400 p-2">
        {items3.length}/5
        <ul className="p-5 min-w-48" ref={target2}>
          {items3.map((item) => (
            <li onClick={() => console.log(`Clicado em ${item}`)} className="mb-0.5 px-2 rounded-md bg-gray-100" key={item}>{item}</li>
          ))}
        </ul>
        </div>

      </div>
    </div>

  );
}