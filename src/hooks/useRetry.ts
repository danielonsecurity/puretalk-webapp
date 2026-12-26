// src/hooks/useRetry.ts
//
// Pictures, GIFs and videos on a bad connection: a load that fails (a name that doesn't
// resolve, a dropped connection) is tried again by itself, then when the browser is back
// online, and otherwise when the person taps "try again".

import { useEffect, useState } from "react";

const DELAYS = [1500, 5000]; // automatic tries

export function useRetry(url: string) {
  const [state, setState] = useState<"loading" | "ok" | "failed">("loading");
  const [attempt, setAttempt] = useState(0); // the element's key: a new one loads from scratch
  const [auto, setAuto] = useState(0);

  const again = () => {
    setState("loading");
    setAttempt((n) => n + 1);
  };

  useEffect(() => {
    setState("loading");
    setAuto(0);
  }, [url]);

  useEffect(() => {
    if (state !== "failed") return;
    const timer = auto < DELAYS.length ? setTimeout(() => (setAuto(auto + 1), again()), DELAYS[auto]) : undefined;
    window.addEventListener("online", again);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", again);
    };
  }, [state, auto]);

  return {
    attempt,
    loading: state === "loading",
    failed: state === "failed",
    /** Still trying by itself. */
    retrying: state === "failed" && auto < DELAYS.length,
    again,
    onLoaded: () => {
      setState("ok");
      setAuto(0);
    },
    onFailed: () => setState("failed"),
  };
}
