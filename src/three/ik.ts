import { Bone, Matrix4, Quaternion, Vector3 } from 'three'

export interface IkSolveOptions {
  maxIterations?: number
  tolerance?: number
}

const tmpV1 = new Vector3()
const tmpV2 = new Vector3()
const tmpQ = new Quaternion()
const tmpM = new Matrix4()

/**
 * Very simple CCD IK solver for a chain of bones ending at endEffector.
 * Mutates bone rotations in-place. Assumes bones have correct bind pose.
 */
export function solveCcdIk(chain: Bone[], endEffector: Bone, targetWorld: Vector3, opts: IkSolveOptions = {}) {
  const maxIterations = opts.maxIterations ?? 15
  const tolerance = opts.tolerance ?? 1e-3

  if (chain.length === 0) return

  let iter = 0
  let error = Infinity

  // update world matrices
  chain[0].parent?.updateMatrixWorld(true)

  while (iter++ < maxIterations && error > tolerance) {
    endEffector.updateWorldMatrix(true, false)
    const effPos = endEffector.getWorldPosition(tmpV1)

    error = effPos.distanceTo(targetWorld)
    if (error <= tolerance) break

    for (let i = chain.length - 1; i >= 0; i--) {
      const joint = chain[i]
      joint.updateWorldMatrix(true, false)

      const jointPos = joint.getWorldPosition(tmpV2)

      // vectors from joint to effector and target
      const vEff = effPos.clone().sub(jointPos).normalize()
      const vTar = targetWorld.clone().sub(jointPos).normalize()

      // compute rotation to align vEff to vTar in joint space
      const axis = vEff.clone().cross(vTar)
      const dot = Math.min(1, Math.max(-1, vEff.dot(vTar)))
      const angle = Math.acos(dot)
      if (axis.lengthSq() < 1e-8 || !isFinite(angle) || angle < 1e-5) continue

      // world-space quaternion from axis/angle
      tmpQ.setFromAxisAngle(axis.normalize(), angle)

      // convert to joint local space
      joint.parent?.updateWorldMatrix(true, false)
      const parentWorldQuat = joint.parent ? joint.parent.getWorldQuaternion(new Quaternion()) : new Quaternion()
      const parentWorldQuatInv = parentWorldQuat.clone().invert()
      const jointWorldQuat = joint.getWorldQuaternion(new Quaternion())

      // apply delta in world
      const newWorldQuat = tmpQ.multiply(jointWorldQuat)
      // convert to local
      const newLocalQuat = parentWorldQuatInv.multiply(newWorldQuat)

      joint.quaternion.copy(newLocalQuat)
      joint.updateMatrixWorld(true)

      // refresh effector world pos for next joint
      endEffector.updateWorldMatrix(true, false)
      effPos.copy(endEffector.getWorldPosition(tmpV1))
    }
  }
}

