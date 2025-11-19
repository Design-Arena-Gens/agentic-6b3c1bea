import React from 'react'
import Sidebar from './components/Sidebar'
import Stage from './three/stage'

export default function App() {
  return (
    <div className="h-screen flex">
      <Sidebar />
      <div className="flex-1 p-2">
        <Stage />
      </div>
    </div>
  )
}

