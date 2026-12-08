// The floors coming apart and together. Each floor's height and opacity, and
// the roof, move on critically damped springs that keep their speed when the
// goal changes mid-move, so a quick hover in and out stays smooth; the diorama
// draws each step.
import { useEffect, useRef, type RefObject } from 'react'
import type { Diorama } from './diorama/Diorama'
import { floorPoses, type FloorPose } from './stack'

/** How quickly the floors settle: a critically damped spring at this rate (per second) takes about 0.45 s. */
const SPRING = 11

/** One step of a critically damped spring: smooth to start, no overshoot, and it keeps its speed if the goal moves. */
function springStep(x: number, v: number, goal: number, dt: number): [number, number] {
  const w = SPRING
  const d = x - goal
  const e = Math.exp(-w * dt)
  const k = v + w * d
  return [goal + (d + k * dt) * e, (v - w * k * dt) * e]
}

type Options = {
  diorama: Diorama | null
  count: number
  focus: number | null
  inside: boolean
  flat: boolean
  reduced: boolean
  poses: RefObject<FloorPose[]>
  roof: RefObject<number>
}

export function useFloorAnimation({ diorama, count, focus, inside, flat, reduced, poses, roof }: Options) {
  const floorRaf = useRef(0)
  const speeds = useRef<{ o: number; a: number }[]>([])
  const roofSpeed = useRef(0)
  useEffect(() => {
    if (!diorama) return
    const goal = floorPoses(count, focus, inside, flat)
    const roofGoal = focus === null ? 1 : 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      let moving = false
      const spring = (from: number, to: number, speed: number, snap: number): [number, number] => {
        if (reduced) return [to, 0]
        const [x, v] = springStep(from, speed, to, dt)
        if (Math.abs(to - x) < snap && Math.abs(v) < snap * 4) return [to, 0]
        moving = true
        return [x, v]
      }
      poses.current.forEach((pose, f) => {
        const sp = speeds.current[f] ?? { o: 0, a: 0 }
        const [o, vo] = spring(pose.o, goal[f].o, sp.o, 0.01)
        const [a, va] = spring(pose.a, goal[f].a, sp.a, 0.002)
        poses.current[f] = { o, a }
        speeds.current[f] = { o: vo, a: va }
      })
      const [r, vr] = spring(roof.current, roofGoal, roofSpeed.current, 0.002)
      roof.current = r
      roofSpeed.current = vr
      diorama.setFloors(poses.current, r, { focus, inside, flat })
      if (moving) floorRaf.current = requestAnimationFrame(step)
    }
    cancelAnimationFrame(floorRaf.current)
    step(last)
    return () => cancelAnimationFrame(floorRaf.current)
  }, [diorama, count, focus, inside, flat, reduced, poses, roof])
}
