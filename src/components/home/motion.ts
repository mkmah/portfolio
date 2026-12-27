import type { Scene } from '~/fur/scene'

/** Degrees of tilt that count as all the way. */
const FULL_TILT = 32

/** iPhones ask first, and only after a tap. Other phones have no such function. */
type Asking = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> }

/** The badge and the shapes follow the way a phone is tilted. */
export function listenToMotion(scene: Scene, button: HTMLButtonElement, track: HTMLElement, signal: AbortSignal) {
  // Browsers only share motion on a secure page, so elsewhere there is nothing to offer.
  if (!matchMedia('(hover: none)').matches || !window.isSecureContext || !('DeviceOrientationEvent' in window)) return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

  /** The angle the phone is held at. It drifts after the reader, so lying down doesn't leave everything leaning. */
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
      // It has to be asked from a tap. Without one the button stays.
      button.hidden = false
    }
  }
  // Safari remembers a yes for the visit, and then this needs no tap.
  void ask()
  button.addEventListener('click', ask, { signal })
  // A tap on the badge turns it over, and is as good a moment to ask.
  track.addEventListener('badge-tap', () => !button.hidden && ask(), { signal })
}
