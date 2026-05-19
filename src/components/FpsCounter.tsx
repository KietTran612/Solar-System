import { useEffect, useState } from 'react';

export function FpsCounter({ fps }: { fps: number }) {
  const [displayFPS, setDisplayFPS] = useState(fps);

  useEffect(() => {
    const intervalId = window.setInterval(() => setDisplayFPS(fps), 1000);
    return () => window.clearInterval(intervalId);
  }, [fps]);

  if (!import.meta.env.DEV) {
    return null;
  }

  return <div className="fps-counter">{displayFPS} FPS</div>;
}
