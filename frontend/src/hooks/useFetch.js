import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../services/api'
import { useLang } from '../context/LanguageContext'

// Runs `fn` (an API call) and tracks loading / error / data. Re-runs when `deps` change or reload() is called.
export default function useFetch(fn, deps = [], { enabled = true } = {}) {
  const { t } = useLang()
  const [state, setState] = useState({ data: null, loading: enabled, error: '' })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!enabled) {
      setState((s) => ({ ...s, loading: false }))
      return undefined
    }
    let alive = true
    setState((s) => ({ ...s, loading: true, error: '' }))
    fn()
      .then((data) => alive && setState({ data, loading: false, error: '' }))
      .catch((err) => alive && setState({ data: null, loading: false, error: errorMessage(err, t) }))
    return () => {
      alive = false
    }
    // eslint-disable-next-line
  }, [...deps, tick, enabled])

  const reload = useCallback(() => setTick((x) => x + 1), [])
  return { ...state, reload }
}
