import React from "react";
import ReactDOM from 'react-dom/client'
import AppDndTutu from "./dnd/App2";
import AppDnd from "./dnd";


const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Failed to find the root element')

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <AppDnd />
  </React.StrictMode>
)
