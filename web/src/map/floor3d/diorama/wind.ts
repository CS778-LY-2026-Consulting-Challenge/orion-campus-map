// The wind, shared by everything that sways: how far it has blown (a phase
// that runs a little faster in the rain), how hard it blows now, and how each
// tree bends after a tap. Shader uniforms read these objects.
import * as THREE from 'three'

export const wind = { value: 0 }
export const gust = { value: 1 }

/** At most this many trees bend on their own; past it, trees share a slot. */
export const SHAKING_TREES = 96
/**
 * Each tree's bend after a tap: how far its outermost twigs are pushed across
 * the ground (x, y, in metres), and how hard its leaves and flowers rustle (z).
 */
export const bends = { value: Array.from({ length: SHAKING_TREES }, () => new THREE.Vector3()) }
