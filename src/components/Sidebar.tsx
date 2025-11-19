import React, { useMemo, useState } from 'react'
import { useAppState } from '@/state/store'
import type { Bone } from 'three'

function BoneItem({ bone, depth }: { bone: Bone, depth: number }) {
  const selected = useAppState(s => s.selectedBone)
  const setSelected = useAppState(s => s.setSelectedBone)

  const hasChildren = (bone.children ?? []).some((c: any) => (c as Bone).isBone)
  const [open, setOpen] = useState(depth < 2)

  return (
    <div className="text-sm">
      <div
        className={`flex items-center gap-2 px-2 py-1 cursor-pointer rounded ${selected?.uuid === bone.uuid ? 'bg-brand-500/30 text-brand-100' : 'hover:bg-slate-700/60'}`}
        onClick={() => setSelected(bone)}
      >
        {hasChildren && (
          <button
            className="w-5 h-5 text-slate-300 hover:text-white"
            onClick={(e) => { e.stopPropagation(); setOpen(o => !o) }}
            aria-label="toggle bone children"
          >
            {open ? '?' : '?'}
          </button>
        )}
        {!hasChildren && <span className="w-5" />}
        <span className="font-mono" style={{ paddingLeft: depth * 6 }}>{bone.name || '(unnamed)'}</span>
      </div>
      {open && hasChildren && (
        <div className="pl-4">
          {bone.children
            .filter((c: any) => (c as Bone).isBone)
            .map((c: any, idx: number) => (
              <BoneItem key={idx} bone={c as Bone} depth={depth + 1} />
            ))}
        </div>
      )}
    </div>
  )
}

export default function Sidebar() {
  const bones = useAppState(s => s.bones)
  const controlMode = useAppState(s => s.controlMode)
  const setControlMode = useAppState(s => s.setControlMode)
  const savePose = useAppState(s => s.savePose)
  const loadPose = useAppState(s => s.loadPose)
  const selected = useAppState(s => s.selectedBone)

  const rootBones = useMemo(() => {
    const set = new Set(bones)
    for (const b of bones) {
      let p = b.parent
      while (p) {
        if ((p as Bone).isBone) set.delete(p as Bone)
        p = p.parent
      }
    }
    return Array.from(set)
  }, [bones])

  return (
    <aside className="panel w-80 h-full flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-700">
        <h2 className="text-lg font-semibold">Shadow Puppets Theater</h2>
        <p className="text-xs text-slate-300">Light & Shadow Simulation</p>
      </div>
      <div className="p-3 border-b border-slate-700 flex items-center gap-2">
        <button
          className={`btn ${controlMode === 'fk' ? '' : 'bg-slate-700 hover:bg-slate-700'} `}
          onClick={() => setControlMode('fk')}
        >
          FK
        </button>
        <button
          className={`btn ${controlMode === 'ik' ? '' : 'bg-slate-700 hover:bg-slate-700'} `}
          onClick={() => setControlMode('ik')}
        >
          IK
        </button>
        <button
          className="btn ml-auto"
          onClick={() => {
            const json = savePose()
            void navigator.clipboard.writeText(json)
          }}
        >
          Save Pose ? Clipboard
        </button>
      </div>
      <div className="p-3 border-b border-slate-700 flex gap-2">
        <textarea
          placeholder="Paste pose JSON here"
          className="w-full h-20 bg-slate-900/60 border border-slate-700 rounded p-2 text-xs font-mono"
          onBlur={(e) => {
            const v = e.currentTarget.value.trim()
            if (v) loadPose(v)
          }}
        />
      </div>

      <div className="flex-1 overflow-auto p-2">
        <h3 className="text-sm font-semibold px-2 mb-2">Bone Hierarchy</h3>
        <div>
          {rootBones.length === 0 && (
            <div className="text-slate-400 text-sm px-2 py-1">No bones loaded yet.</div>
          )}
          {rootBones.map((b, i) => <BoneItem key={i} bone={b} depth={0} />)}
        </div>
      </div>

      <div className="p-3 border-t border-slate-700">
        <h3 className="text-sm font-semibold mb-2">Bone Rotation</h3>
        {selected ? (
          <BoneRotation bone={selected} />
        ) : (
          <div className="text-slate-400 text-sm">Select a bone to edit rotation.</div>
        )}
      </div>
    </aside>
  )
}

function BoneRotation({ bone }: { bone: Bone }) {
  const [, force] = useState(0)
  const rerender = () => force(x => x + 1)

  const setEuler = (axis: 'x' | 'y' | 'z', v: number) => {
    bone.rotation[axis] = v
    bone.updateMatrixWorld(true)
    rerender()
  }
  const deg = (r: number) => (r * 180 / Math.PI).toFixed(1)

  return (
    <div className="space-y-2">
      <div className="text-xs text-slate-300 font-mono">{bone.name || '(unnamed)'}</div>
      {(['x','y','z'] as const).map(axis => (
        <div key={axis}>
          <label className="flex items-center gap-2 text-xs mb-1 uppercase tracking-wide">
            <span className="w-10">Rotate {axis.toUpperCase()}</span>
            <span className="opacity-70">{deg(bone.rotation[axis] as number)}?</span>
          </label>
          <input
            type="range"
            min={-Math.PI}
            max={Math.PI}
            step={0.01}
            value={bone.rotation[axis] as number}
            onChange={(e) => setEuler(axis, Number(e.currentTarget.value))}
            className="w-full"
          />
        </div>
      ))}
    </div>
  )
}

