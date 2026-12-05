"use client";

import { useState, type PointerEvent, type ReactNode } from "react";

interface HeroTiltCardProps {
  children: ReactNode;
  className?: string;
  maxDeg?: number;
}

export function HeroTiltCard({ children, className = "", maxDeg = 10 }: HeroTiltCardProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 30, active: false });

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * maxDeg * 2,
      ry: (px - 0.5) * maxDeg * 2,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const reset = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 30, active: false });

  return (
    <div style={{ perspective: "1100px" }} className={className}>
      <div
        onPointerMove={onMove}
        onPointerLeave={reset}
        style={{
          transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(${tilt.active ? 1.015 : 1})`,
          transition: tilt.active ? "transform 90ms ease-out" : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
          transformStyle: "preserve-3d",
        }}
        className="relative"
      >
        {children}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-3xl transition-opacity duration-300"
          style={{
            opacity: tilt.active ? 0.55 : 0,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, color-mix(in oklab, var(--primary) 26%, transparent), transparent 60%)`,
          }}
        />
      </div>
    </div>
  );
}
