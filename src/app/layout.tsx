import type { Metadata } from "next";
import { Inter, Source_Serif_4, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { AppProviders } from "@/components/providers";
import LayoutShell from "@/components/layout-shell";

const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const fontSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-serif",
});

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "PinkSupport - AI Customer Support Dashboard",
  description: "A premium AI-powered customer support dashboard with real-time ticketing, analytics, and knowledge base controls.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={cn(
        "min-h-screen font-sans antialiased bg-background text-foreground selection:bg-primary/20",
        fontSans.variable,
        fontSerif.variable,
        fontMono.variable
      )}>
        <AppProviders>
          <LayoutShell>
            {children}
          </LayoutShell>
        </AppProviders>
      </body>
    </html>
  );
}
