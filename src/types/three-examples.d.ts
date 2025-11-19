declare module 'three/examples/jsm/controls/OrbitControls.js' {
  import { Camera, EventDispatcher, MOUSE, Raycaster, TOUCH, Vector3, Object3D } from 'three'
  export class OrbitControls extends EventDispatcher {
    constructor(object: Camera, domElement?: HTMLElement)
    object: Camera
    domElement: HTMLElement
    enabled: boolean
    target: Vector3
    minDistance: number
    maxDistance: number
    minZoom: number
    maxZoom: number
    minPolarAngle: number
    maxPolarAngle: number
    minAzimuthAngle: number
    maxAzimuthAngle: number
    enableDamping: boolean
    dampingFactor: number
    enableZoom: boolean
    zoomSpeed: number
    enableRotate: boolean
    rotateSpeed: number
    enablePan: boolean
    panSpeed: number
    screenSpacePanning: boolean
    keyPanSpeed: number
    autoRotate: boolean
    autoRotateSpeed: number
    keys: { LEFT: string; UP: string; RIGHT: string; BOTTOM: string }
    mouseButtons: { LEFT: MOUSE; MIDDLE: MOUSE; RIGHT: MOUSE }
    touches: { ONE: TOUCH; TWO: TOUCH }
    saveState(): void
    update(): boolean
    reset(): void
    dispose(): void
  }
}
declare module 'three/examples/jsm/controls/TransformControls.js' {
  import { Camera, Object3D, EventDispatcher } from 'three'
  export class TransformControls extends Object3D {
    constructor(camera: Camera, domElement?: HTMLElement)
    attach(object: Object3D): this
    detach(): this
    setMode(mode: 'translate' | 'rotate' | 'scale'): void
    dispose(): void
    enabled: boolean
    dragging: boolean
    addEventListener(type: string, listener: (event: any) => void): void
  }
}
declare module 'three/examples/jsm/loaders/GLTFLoader.js' {
  import { LoadingManager, Group, Texture } from 'three'
  export interface GLTF {
    scene: Group
    scenes: Group[]
    animations: any[]
    cameras: any[]
    asset: Record<string, any>
    userData: any
  }
  export class GLTFLoader {
    constructor(manager?: LoadingManager)
    load(url: string, onLoad: (gltf: GLTF) => void, onProgress?: (e: ProgressEvent) => void, onError?: (e: ErrorEvent | Error) => void): void
  }
}

