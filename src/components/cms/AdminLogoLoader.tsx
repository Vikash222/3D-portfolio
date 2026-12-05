"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

interface LoaderProps {
  logoUrl?: string;
  name?: string;
}

export function AdminLogoLoader({
  logoUrl = "/images/vikash-closeup.jpg",
  name = "Vikash Kumar",
}: LoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="dark fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#08090d] text-[#f5f2ea]"
    >
      <div
        className="pointer-events-none absolute h-64 w-64 rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, #d4af37 0%, transparent 70%)" }}
      />
      <div className="relative flex h-28 w-28 items-center justify-center">
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-dashed border-[#d4af37]/70" />
        <Image
          src={logoUrl}
          alt={name}
          width={96}
          height={96}
          priority
          className="relative h-22 w-22 rounded-full border-2 border-[#d4af37] bg-black object-cover object-top shadow-2xl"
        />
      </div>
      <p className="relative mt-5 font-heading text-lg font-bold tracking-tight">{name}</p>
      <div className="relative mt-3 h-1 w-28 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-[#d4af37]" />
      </div>
    </div>
  );
}

export function AdminOpeningSplash(props: LoaderProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("vk_admin_splash") === "1") {
        const fast = setTimeout(() => setVisible(false), 0);
        return () => clearTimeout(fast);
      }
      sessionStorage.setItem("vk_admin_splash", "1");
    } catch {
      // Ignore storage failures
    }
    const timer = setTimeout(() => setVisible(false), 950);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;
  return <AdminLogoLoader {...props} />;
}
