import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { AppStateProvider } from "@/components/ui/AppState";
import { ToastProvider } from "@/components/ui";
import { Shell } from "@/components/shell/Shell";
import "./globals.css";
import "leaflet/dist/leaflet.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-heading",
});
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "HARONG | Student housing near NCF",
  description: "A frontend-only sample demo for finding student housing and future roommates around Naga City.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#17492f",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${inter.variable}`}>
      <body>
        <ToastProvider>
          <AppStateProvider>
            <Shell>{children}</Shell>
          </AppStateProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
