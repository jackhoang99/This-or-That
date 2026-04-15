import type { Metadata, Viewport } from "next";
import { Press_Start_2P } from "next/font/google";
import "./globals.css";

const pixelFont = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-pixel",
});

export const metadata: Metadata = {
  title: "Soulbond — How well do you know each other?",
  description: "A cute pixel-art couples game to see how well you know each other!",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  // Re-measure the layout viewport when the on-screen keyboard opens so
  // 100dvh and friends shrink to the visible area instead of triggering
  // iOS's "scroll into view" jump on focus.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={pixelFont.variable}>
      <body style={{ fontFamily: "var(--font-pixel), monospace" }}>
        {children}
        {/* Global credit — pinned bottom on every route so it shows up
            in versus/group/profile screens too, not just the classic
            Game.tsx footer. fixed + low z keeps it under modals. */}
        <footer className="fixed inset-x-0 bottom-1 text-center pointer-events-none z-0">
          <p className="text-[7px] opacity-40">Made with love by Jack Hoang ♥</p>
        </footer>
      </body>
    </html>
  );
}
