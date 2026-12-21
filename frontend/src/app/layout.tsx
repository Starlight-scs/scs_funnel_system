import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { DM_Sans, Manrope } from "next/font/google";
import "./globals.css";
import AttributionCapture from "@/components/AttributionCapture";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.unlockthenextstep.com"),
  title: {
    default: "Unlock The Next Step",
    template: "%s | Unlock The Next Step",
  },
  description:
    "Personalized career and financial guidance funnels. Find the path that fits your situation — new careers, internships, advising, and financial planning.",
  openGraph: {
    type: "website",
    siteName: "Unlock The Next Step",
    title: "Unlock The Next Step",
    description:
      "There's a place for you here — let's find it. Explore career opportunities, internships, and financial guidance.",
    url: "https://www.unlockthenextstep.com",
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 630,
        alt: "Unlock The Next Step",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Unlock The Next Step",
    description:
      "There's a place for you here — let's find it. Explore career opportunities, internships, and financial guidance.",
    images: ["/og.jpg"],
  },
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AttributionCapture />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
