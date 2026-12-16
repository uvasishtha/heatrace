import type { Metadata } from "next";
import type { ReactNode } from "react";
import Navigation from "@/components/Navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: "Heatrace — Deployment Intelligence",
  description: "Connect GitHub deployments with Datadog telemetry to detect production regressions.",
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
