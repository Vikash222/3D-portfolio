import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Vikash Portfolio CMS",
  manifest: "/admin/manifest.webmanifest",
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Portfolio CMS",
  },
  icons: {
    apple: "/admin/icon/192",
    icon: "/admin/icon/192",
  },
};

export const viewport: Viewport = {
  themeColor: "#08090D",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
