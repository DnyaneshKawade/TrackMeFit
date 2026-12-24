// Numbers that count up to their new value (spec T-268), like a real gauge.
// Under 400 ms, and none at all when motion is off or the phone asks for
// less motion: then the number just changes.

import { useEffect, useRef, useState } from 'react'
import { motionOn } from '../settings/motion'

const COUNT_MS = 400

function useCountUp(value: number, ms = COUNT_MS): number {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = from.current
    from.current = value
    // Without matchMedia (tests, old browsers) the number just changes.
    if (start === value || typeof window.matchMedia !== 'function' || !motionOn()) {
      setShown(value)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms)
      const eased = 1 - (1 - k) ** 3
      setShown(start + (value - start) * eased)
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value, ms])
  return shown
}

/** The number, rounded like `format` says, counting up when it changes. */
export function CountUp({ value, format = (n) => String(Math.round(n)) }: { value: number; format?: (n: number) => string }) {
  return <>{format(useCountUp(value))}</>
}
