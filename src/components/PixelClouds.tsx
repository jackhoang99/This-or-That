"use client";

import { useEffect, useState } from "react";

interface Cloud {
  id: number;
  top: number;
  size: number;
  duration: number;
  delay: number;
}

export default function PixelClouds() {
  const [clouds, setClouds] = useState<Cloud[]>([]);

  useEffect(() => {
    const c: Cloud[] = [
      { id: 0, top: 1, size: 80, duration: 55, delay: 0 },
      { id: 1, top: 8, size: 65, duration: 65, delay: -20 },
      { id: 2, top: 4, size: 90, duration: 50, delay: -40 },
      { id: 3, top: 12, size: 70, duration: 60, delay: -10 },
      { id: 4, top: 6, size: 100, duration: 58, delay: -50 },
      { id: 5, top: 10, size: 75, duration: 62, delay: -30 },
    ];
    setClouds(c);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[1] overflow-hidden">
      {clouds.map((c) => (
        <div
          key={c.id}
          className="pixel-cloud"
          style={{
            top: `${c.top}%`,
            animationDuration: `${c.duration}s`,
            animationDelay: `${c.delay}s`,
          }}
        >
          <img
            src="/pixel-cloud.gif"
            alt=""
            style={{ width: c.size, height: "auto" }}
          />
        </div>
      ))}
    </div>
  );
}
