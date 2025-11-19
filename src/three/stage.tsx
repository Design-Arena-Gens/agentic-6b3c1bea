import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { useAppState } from '@/state/store'
import { solveCcdIk } from './ik'

const MODEL_URL = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/SimpleSkin/glTF/SimpleSkin.gltf'

export default function Stage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const setBones = useAppState(s => s.setBones)
  const setPuppetRoot = useAppState(s => s.setPuppetRoot)
  const selectedBone = useAppState(s => s.selectedBone)
  const controlMode = useAppState(s => s.controlMode)
  const [puppetMode, setPuppetMode] = useState<'translate' | 'rotate' | 'scale'>('translate')

  const state = useMemo(() => ({
    renderer: null as THREE.WebGLRenderer | null,
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(50, 1, 0.1, 100),
    orbit: null as OrbitControls | null,
    gizmo: null as TransformControls | null,
    mixer: null as THREE.AnimationMixer | null,
    clock: new THREE.Clock(),
    puppetGroup: new THREE.Group(),
    ikTarget: new THREE.Mesh(
      new THREE.SphereGeometry(0.05),
      new THREE.MeshBasicMaterial({ color: 0xffaa00 })
    ),
    endEffector: null as THREE.Bone | null
  }), [])

  useEffect(() => {
    if (!canvasRef.current) return
    const context = canvasRef.current.getContext('webgl2')
    if (!context) {
      alert('WebGL2 not supported. This app requires WebGL2.')
      return
    }

    const renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current!, antialias: true, context })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(canvasRef.current!.clientWidth, canvasRef.current!.clientHeight, false)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    state.renderer = renderer

    const scene = state.scene
    scene.background = new THREE.Color(0x0f172a)

    const camera = state.camera
    camera.position.set(2, 1.5, 3)

    // lights
    const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6)
    hemi.position.set(0, 2, 0)
    scene.add(hemi)

    const dir = new THREE.DirectionalLight(0xffffff, 1.0)
    dir.position.set(3, 5, 2)
    dir.castShadow = true
    dir.shadow.mapSize.set(2048, 2048)
    scene.add(dir)

    // stage
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.MeshStandardMaterial({ color: 0x1f2937 })
    )
    plane.rotation.x = -Math.PI / 2
    plane.receiveShadow = true
    scene.add(plane)

    // puppet group
    state.puppetGroup.position.set(0, 0, 0)
    scene.add(state.puppetGroup)
    setPuppetRoot(state.puppetGroup)

    // controls
    state.orbit = new OrbitControls(camera, renderer.domElement)
    state.orbit.enableDamping = true

    state.gizmo = new TransformControls(camera, renderer.domElement)
    scene.add(state.gizmo)
    state.gizmo.addEventListener('dragging-changed', (e: any) => {
      state.orbit!.enabled = !e.value
    })

    // Load GLTF
    const loader = new GLTFLoader()
    loader.load(MODEL_URL, (gltf) => {
      const root = gltf.scene
      root.traverse(obj => {
        obj.castShadow = true
        obj.receiveShadow = true
      })
      state.puppetGroup.add(root)

      // collect bones
      const bones: THREE.Bone[] = []
      root.traverse(o => {
        if ((o as THREE.Bone).isBone) bones.push(o as THREE.Bone)
      })
      setBones(bones)

      // pick an end effector (last bone)
      if (bones.length > 0) {
        state.endEffector = bones[bones.length - 1]
      }

      // place IK target near end effector
      if (state.endEffector) {
        state.endEffector.updateWorldMatrix(true, false)
        state.endEffector.getWorldPosition(state.ikTarget.position)
        scene.add(state.ikTarget)
        state.gizmo!.attach(state.ikTarget)
        state.gizmo!.setMode('translate')
      }
    })

    const onResize = () => {
      const w = canvasRef.current!.clientWidth
      const h = canvasRef.current!.clientHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    window.addEventListener('resize', onResize)
    onResize()

    const grid = new THREE.GridHelper(10, 20, 0x444444, 0x333333)
    scene.add(grid)

    const tick = () => {
      const dt = state.clock.getDelta()
      state.orbit?.update()
      state.mixer?.update(dt)

      // IK solving
      if (controlMode === 'ik' && state.endEffector) {
        // build a small chain of last 3 bones
        const chain: THREE.Bone[] = []
        let b: THREE.Object3D | null = state.endEffector
        while (b && chain.length < 3) {
          if ((b as THREE.Bone).isBone) chain.unshift(b as THREE.Bone)
          b = b.parent
        }
        const targetPos = state.ikTarget.getWorldPosition(new THREE.Vector3())
        solveCcdIk(chain, state.endEffector, targetPos, { maxIterations: 10, tolerance: 1e-3 })
      }

      renderer.render(scene, camera)
      requestAnimationFrame(tick)
    }
    tick()

    return () => {
      window.removeEventListener('resize', onResize)
      state.gizmo?.detach()
      renderer.dispose()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasRef])

  // Attach gizmo to selected bone in FK mode
  useEffect(() => {
    if (!state.gizmo) return
    if (controlMode === 'fk' && selectedBone) {
      state.gizmo.attach(selectedBone)
      state.gizmo.setMode('rotate')
    } else if (controlMode === 'ik') {
      state.gizmo.attach(state.ikTarget)
      state.gizmo.setMode('translate')
    } else {
      state.gizmo.detach()
    }
  }, [selectedBone, controlMode, state])

  return (
    <div className="flex-1 h-full panel overflow-hidden relative">
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="absolute top-2 right-2 flex gap-2 bg-slate-900/70 border border-slate-700 rounded-lg p-2">
        <button
          className={`btn ${puppetMode === 'translate' ? '' : 'bg-slate-700 hover:bg-slate-700'}`}
          onClick={() => {
            setPuppetMode('translate')
            state.gizmo?.attach(state.puppetGroup)
            state.gizmo?.setMode('translate')
          }}
        >
          Move Puppet
        </button>
        <button
          className={`btn ${puppetMode === 'rotate' ? '' : 'bg-slate-700 hover:bg-slate-700'}`}
          onClick={() => {
            setPuppetMode('rotate')
            state.gizmo?.attach(state.puppetGroup)
            state.gizmo?.setMode('rotate')
          }}
        >
          Rotate Puppet
        </button>
        <button
          className={`btn ${puppetMode === 'scale' ? '' : 'bg-slate-700 hover:bg-slate-700'}`}
          onClick={() => {
            setPuppetMode('scale')
            state.gizmo?.attach(state.puppetGroup)
            state.gizmo?.setMode('scale')
          }}
        >
          Scale Puppet
        </button>
      </div>
    </div>
  )
}

