import type { Metadata } from "next";
import type { ReactNode } from "react";
import Navigation from "@/components/Navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: "Heatrace — AI Usage Analytics",
  description: "Analyze organizational AI usage, token consumption, reported spend, and adoption from workspace data.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-void text-bone">
        <Navigation />
        {children}
      </body>
    </html>
  );
}
