import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { MeProvider } from "@/components/MeProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Family Calorie Tracker",
  description: "Track meals, calories, macros and micronutrients for the whole family.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={geistSans.variable}>
      <body>
        <MeProvider>{children}</MeProvider>
      </body>
    </html>
  );
}
