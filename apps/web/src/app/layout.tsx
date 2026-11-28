import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pulih",
  description: "Pendamping pemulihan dari judi online.",
};

// Font is intentionally not loaded yet. Satria picks it after research
// (WBS 1.4) and it is then added through next/font with its license recorded.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
