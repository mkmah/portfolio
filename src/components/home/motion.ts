import type { Scene } from '~/fur/scene'

const FULL_TILT = 32

/** iPhones ask first, and only after a tap. Other phones have no such function. */
type Asking = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> }

export function listenToMotion(scene: Scene, button: HTMLButtonElement, track: HTMLElement, signal: AbortSignal) {
  if (!matchMedia('(hover: none)').matches || !window.isSecureContext || !('DeviceOrientationEvent' in window)) return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

  let rest: { beta: number; gamma: number } | null = null
  const follow = ({ beta, gamma }: DeviceOrientationEvent) => {
    if (beta === null || gamma === null) return
    rest ??= { beta, gamma: 0 }
    rest.beta += (beta - rest.beta) * 0.01
    const limit = (degrees: number) => Math.max(-1, Math.min(1, degrees / FULL_TILT))
    scene.lean(limit(gamma - rest.gamma), limit(rest.beta - beta))
  }
  const listen = () => {
    button.hidden = true
    removeEventListener('deviceorientation', follow)
    addEventListener('deviceorientation', follow, { signal })
  }

  const { requestPermission } = DeviceOrientationEvent as Asking
  if (!requestPermission) return listen()

  const ask = async () => {
    try {
      if ((await requestPermission.call(DeviceOrientationEvent)) === 'granted') return listen()
      button.hidden = true
    } catch {
      button.hidden = false
    }
  }
  // Safari remembers a yes for the visit, and then this needs no tap.
  void ask()
  button.addEventListener('click', ask, { signal })
  track.addEventListener('badge-tap', () => !button.hidden && ask(), { signal })
}
