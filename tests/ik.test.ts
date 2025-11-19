import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { solveCcdIk } from '@/three/ik'

function buildChain(len: number) {
  const root = new THREE.Bone()
  root.position.set(0, 0, 0)
  let prev: THREE.Bone = root
  const bones: THREE.Bone[] = [root]
  for (let i = 1; i < len; i++) {
    const b = new THREE.Bone()
    b.position.set(0, 0.5, 0)
    prev.add(b)
    bones.push(b)
    prev = b
  }
  return { root, bones, end: bones[bones.length - 1] }
}

describe('solveCcdIk', () => {
  it('moves end effector near the target', () => {
    const { root, bones, end } = buildChain(3)
    const target = new THREE.Vector3(0.5, 0.8, 0.1)
    root.updateMatrixWorld(true)
    solveCcdIk(bones, end, target, { maxIterations: 20, tolerance: 1e-3 })
    end.updateMatrixWorld(true)
    const pos = end.getWorldPosition(new THREE.Vector3())
    expect(pos.distanceTo(target)).toBeLessThan(0.2)
  })
})

