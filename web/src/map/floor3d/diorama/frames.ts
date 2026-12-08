// What the 3D diorama drew in its last frame, for the ?fps readout
// (dev/FpsMeter.tsx). Written once a frame by the diorama; null while no 3D
// view is open.
export const drawStats: { current: { calls: number; triangles: number } | null } = { current: null }
