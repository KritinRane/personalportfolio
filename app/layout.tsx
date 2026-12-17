import type { Metadata } from "next";
import "./globals.css";
import Navigation from "@/components/Navigation";

export const metadata: Metadata = {
  title: { default: "Kritin Rane — Software & Curiosity", template: "%s — Kritin Rane" },
  description:
    "Kritin Rane, Computer Science student at Stevens Institute of Technology. Incoming SDE at Amazon (Winter 2026) and incoming Business & Technology Associate Consultant Intern at ZS (Summer 2027).",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Inter:wght@400;500;600&display=swap" />
      </head>
      <body><a className="skip-link" href="#content">Skip to content</a><div className="site-shell"><Navigation /><div id="content">{children}</div></div></body>
    </html>
  );
}
