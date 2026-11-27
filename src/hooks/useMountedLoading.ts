import { useEffect, useState } from 'react'

/** Simulates the initial data request while the API layer is not connected. */
export function useMountedLoading(delay = 650) {
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), delay)
    return () => window.clearTimeout(timer)
  }, [delay])

  return loading
}
