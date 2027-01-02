import { useCallback, useEffect, useMemo, useState } from 'react';

interface WaitState {
  endsAt: number | undefined;
  seconds: number;
  ended: boolean;
}

const IDLE: WaitState = { endsAt: undefined, seconds: 0, ended: false };

export interface Wait {
  /** Seconds left, counting down once a second; 0 when there is no wait. */
  seconds: number;
  /** True after a wait that has run out, until the next one starts. */
  ended: boolean;
  start(seconds: number): void;
  clear(): void;
}

/** The wait after `rate_limited`: shown and respected. It counts down once a second and announces nothing itself. */
export function useWait(): Wait {
  const [state, setState] = useState<WaitState>(IDLE);

  useEffect(() => {
    const endsAt = state.endsAt;
    if (endsAt === undefined) return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setState((current) => {
        if (current.endsAt !== endsAt) return current;
        return left === 0
          ? { endsAt: undefined, seconds: 0, ended: true }
          : { ...current, seconds: left };
      });
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, [state.endsAt]);

  const start = useCallback((seconds: number) => {
    const whole = Math.max(1, Math.ceil(seconds));
    setState({ endsAt: Date.now() + whole * 1000, seconds: whole, ended: false });
  }, []);
  const clear = useCallback(() => {
    setState(IDLE);
  }, []);

  return useMemo(
    () => ({ seconds: state.seconds, ended: state.ended, start, clear }),
    [state.seconds, state.ended, start, clear],
  );
}
