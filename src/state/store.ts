import { create } from 'zustand'
import type { Object3D, Bone } from 'three'

export type ControlMode = 'fk' | 'ik'

export interface PoseRotation {
  boneName: string
  quaternion: [number, number, number, number]
}

export interface AppState {
  initialized: boolean
  setInitialized: (v: boolean) => void

  puppetRoot: Object3D | null
  setPuppetRoot: (obj: Object3D | null) => void

  bones: Bone[]
  setBones: (bones: Bone[]) => void

  selectedBone: Bone | null
  setSelectedBoneByName: (name: string) => void
  setSelectedBone: (bone: Bone | null) => void

  controlMode: ControlMode
  setControlMode: (m: ControlMode) => void

  ikTargetName: string | null
  setIkTargetName: (name: string | null) => void

  savePose: () => string
  loadPose: (poseJson: string) => void
}

export const useAppState = create<AppState>((set, get) => ({
  initialized: false,
  setInitialized: (v) => set({ initialized: v }),

  puppetRoot: null,
  setPuppetRoot: (obj) => set({ puppetRoot: obj }),

  bones: [],
  setBones: (bones) => {
    const currentSelected = get().selectedBone
    let selected: Bone | null = currentSelected
    if (currentSelected) {
      selected = bones.find(b => b.name === currentSelected.name) ?? null
    }
    set({ bones, selectedBone: selected })
  },

  selectedBone: null,
  setSelectedBoneByName: (name) => {
    const bone = get().bones.find(b => b.name === name) ?? null
    set({ selectedBone: bone })
  },
  setSelectedBone: (bone) => set({ selectedBone: bone }),

  controlMode: 'fk',
  setControlMode: (m) => set({ controlMode: m }),

  ikTargetName: null,
  setIkTargetName: (name) => set({ ikTargetName: name }),

  savePose: () => {
    const bones = get().bones
    const pose: PoseRotation[] = bones.map(b => ({
      boneName: b.name,
      quaternion: [b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w]
    }))
    const json = JSON.stringify(pose, null, 2)
    try {
      localStorage.setItem('shadow-puppets-pose', json)
    } catch {}
    return json
  },
  loadPose: (poseJson: string) => {
    try {
      const pose = JSON.parse(poseJson) as PoseRotation[]
      const bones = get().bones
      for (const p of pose) {
        const b = bones.find(bb => bb.name === p.boneName)
        if (b && Array.isArray(p.quaternion) && p.quaternion.length === 4) {
          const [x, y, z, w] = p.quaternion
          b.quaternion.set(x, y, z, w)
          b.updateMatrixWorld(true)
        }
      }
    } catch {
      // ignore invalid pose
    }
  }
}))

