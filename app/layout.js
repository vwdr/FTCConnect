import "./globals.css";
import "leaflet/dist/leaflet.css";
import { Bebas_Neue, Space_Grotesk } from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const bebas = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
});

const space = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "FTCConnect | Discover FIRST Tech Challenge Teams Worldwide",
    template: "%s | FTCConnect",
  },
  description:
    "Discover FIRST Tech Challenge teams around the world. Search by country, state, school, or team number and connect through team-published profiles.",
  applicationName: SITE_NAME,
  verification: {
    google: "X3R1nhw6UC0PxS2_nTNftxEgWN7qB17yH2avv0TJcWg",
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: "FTCConnect | Discover FIRST Tech Challenge Teams Worldwide",
    description:
      "Discover FIRST Tech Challenge teams worldwide, explore public team profiles, and connect with the global robotics community.",
  },
  twitter: {
    card: "summary",
    title: "FTCConnect | Discover FIRST Tech Challenge Teams Worldwide",
    description:
      "Discover FIRST Tech Challenge teams worldwide, explore public team profiles, and connect with the global robotics community.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={[space.variable, bebas.variable].join(" ")}>{children}</body>
    </html>
  );
}
