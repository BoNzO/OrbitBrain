import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ClipboardWatcher } from "@/components/capture/ClipboardWatcher";

export const metadata: Metadata = {
  title: "MIRROR",
  description: "Il tuo specchio cognitivo",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "MIRROR",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#01000a",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="it" className="dark">
      <body className="bg-void-950 text-blue-100 font-body antialiased">
        <ClipboardWatcher />
        {children}
      </body>
    </html>
  );
}
