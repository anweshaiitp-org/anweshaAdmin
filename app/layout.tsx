import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";
import Providers from "./providers";
import TooltipLayer from "@/components/ui/TooltipLayer";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Anwesha Admin", template: "%s · Anwesha Admin" },
  description: "Admin portal of Anwesha, IIT Patna",
  icons: { icon: "/icon.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#12161d" },
  ],
};

/** Runs before the first paint, so the page never flashes in the other theme. */
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
        <TooltipLayer />
        <Toaster
          position="top-center"
          containerStyle={{ top: 104 }}
          toastOptions={{
            style: { background: "var(--surface)", color: "var(--ink)", border: "1px solid var(--line)", borderRadius: 8, fontSize: 14, boxShadow: "var(--shadow-xl)" },
          }}
        />
      </body>
    </html>
  );
}
