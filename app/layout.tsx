import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LA4CS Challenge Quiz",
  description: "Private linear algebra practice with a 50-question final revision set covering linearity, cofactor expansion, determinants, elimination, rank, bases, orthogonality and QR.",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
