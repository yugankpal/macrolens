import type { Metadata, Viewport } from "next";
import "./globals.css";
import { NutritionProvider } from "@/components/NutritionProvider";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "MacroLens — AI Meal & Macro Tracker for Fitness",
  description:
    "Snap or upload any meal photo to instantly track calories, protein, carbs, fats, and micronutrients — tuned for gym, running, and Indian + global meals.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#090d12",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <NutritionProvider>
          <AppShell>{children}</AppShell>
        </NutritionProvider>
      </body>
    </html>
  );
}
