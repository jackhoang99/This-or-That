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
    const c: Cloud[] = [];
    for (let i = 0; i < 10; i++) {
      c.push({
        id: i,
        top: 2 + Math.random() * 25,
        size: 60 + Math.random() * 60,
        duration: 40 + Math.random() * 40,
        delay: -(Math.random() * 80),
      });
    }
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
