import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BALAJI AI — INTELLIGENCE WITHOUT LIMITS",
  description:
    "Ultra-premium 3D animated AI intelligence, student learning, career preparation, and multi-provider productivity platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#050505] text-[#E7E7E7] antialiased">
        {children}
      </body>
    </html>
  );
}
