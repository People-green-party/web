import { useEffect, useState } from "react";

// Share a single clock across all deadline labels on a portal page.
export function usePortalTime() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}
