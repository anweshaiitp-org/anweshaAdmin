import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import Toaster from "@/components/ui/Toaster";
import TooltipLayer from "@/components/ui/TooltipLayer";
import { lookScript } from "@/lib/look";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Anwesha Admin", template: "%s · Anwesha Admin" },
  description: "Admin portal of Anwesha, IIT Patna",
  icons: { icon: "/icon.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#1c1119",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: lookScript }} />
      </head>
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
        <TooltipLayer />
        <Toaster />
      </body>
    </html>
  );
}
