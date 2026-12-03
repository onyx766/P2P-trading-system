import { useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import type * as THREE from 'three'
import { VIEW_LAYER } from './ContactLine'

// A perspective camera that frames a composition the way CSS object-fit frames an image, so a live canvas of any
// shape shows exactly what its poster (rendered at the composition's own aspect) shows in the same box.

export type Vec3 = readonly [number, number, number]

/** A part of the composition's frame, as fractions of its width and height (left, top, width, height). */
export interface FrameCrop { x: number; y: number; w: number; h: number }

/**
 * The scene's camera, made the canvas's default. The camera stands at `position` and looks at `target`; the
 * composition is the frame of aspect `frame` (width / height) that a lens of vertical field of view `fov` would take
 * from there, moved by `shift` (a shift lens: fractions of the frame's width and height, +x right, +y up) without
 * turning the camera. Without `crop`, that frame is fitted whole into the canvas, centred (object-fit: contain): a
 * wider canvas shows more at the sides, a narrower one more above and below. With `crop` the canvas shows only that
 * part of the frame (give the canvas the crop's aspect): one composition, several poster crops that agree.
 */
export function FramedCamera({ fov, frame, position, target, shift, crop, near = 1, far = 80 }: {
  fov: number
  frame: number
  position: Vec3
  target: Vec3
  shift?: readonly [number, number]
  crop?: FrameCrop
  near?: number
  far?: number
}) {
  const ref = useRef<THREE.PerspectiveCamera>(null)
  const set = useThree((state) => state.set)
  const width = useThree((state) => state.size.width)
  const height = useThree((state) => state.size.height)

  useLayoutEffect(() => {
    const camera = ref.current
    if (!camera) return
    // The canvas would otherwise reset the aspect on resize behind our back.
    Object.assign(camera, { manual: true })
    // Also see what only this camera should see (the contact cards; ContactShadows must not).
    camera.layers.enable(VIEW_LAYER)
    camera.position.set(position[0], position[1], position[2])
    camera.lookAt(target[0], target[1], target[2])

    // Work in tangent units (the image plane at distance 1). The frame is 2 * frameH high and frame times that wide.
    const frameH = Math.tan((fov * Math.PI) / 360), frameW = frameH * frame
    const [sx, sy] = shift ?? [0, 0]
    let viewH: number, viewAspect: number, left: number, top: number
    if (crop) {
      viewAspect = (crop.w * frame) / crop.h
      viewH = frameH * crop.h
      left = -frameW + 2 * frameW * crop.x
      top = frameH - 2 * frameH * crop.y
    } else {
      viewAspect = width / Math.max(1, height)
      viewH = viewAspect >= frame ? frameH : frameW / viewAspect
      left = -viewH * viewAspect
      top = viewH
    }
    left += 2 * frameW * sx
    top += 2 * frameH * sy
    // The camera's own frustum is centred; a view offset moves the window to where the frame actually is.
    camera.fov = (Math.atan(viewH) * 360) / Math.PI
    camera.aspect = viewAspect
    const unit = 1000 / (2 * viewH)
    const fullW = viewAspect * 1000
    camera.setViewOffset(fullW, 1000, (left + viewH * viewAspect) * unit, (viewH - top) * unit, fullW, 1000)
    camera.updateProjectionMatrix()
  }, [fov, frame, position, target, shift, crop, width, height])

  useLayoutEffect(() => {
    const camera = ref.current
    if (camera) set({ camera })
  }, [set])

  return <perspectiveCamera ref={ref} near={near} far={far} />
}
