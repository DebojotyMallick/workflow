import { useEffect, useState } from 'react';
import { api } from '../services/api';

const INITIAL = { loading: true, online: false, geminiConfigured: false, geminiReachable: null, geminiError: '', strict: false };

export function useServerStatus() {
  const [status, setStatus] = useState(INITIAL);
  useEffect(() => {
    let alive = true;
    api.health(true) // deep check: verifies the Gemini key with a tiny live call
      .then((d) => alive && setStatus({
        loading: false, online: true, geminiConfigured: !!d.geminiConfigured,
        geminiReachable: d.geminiReachable ?? null, geminiError: d.geminiError || '', strict: !!d.strict,
      }))
      .catch(() => alive && setStatus({ ...INITIAL, loading: false }));
    return () => { alive = false; };
  }, []);
  return status;
}
