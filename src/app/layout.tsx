import "@/assets/css/bootstrap.min.css";
import "@/assets/css/home.css";
import "@/assets/css/index.css";
import { config } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";
import { Roboto, Roboto_Mono } from "next/font/google";
import type { Metadata } from "next";
config.autoAddCss = false;
const robotoSans = Roboto({
  variable: "--font-roboto-sans",
  subsets: ["latin"],
  display: "swap",
});

const robotoMono = Roboto_Mono({
  variable: "--font-roboto-mono",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.URL ?? process.env.DEPLOY_PRIME_URL;

const TITLE = "Meta Verified";
const DESCRIPTION =
    "Your page has met the requirements to receive the Meta Verified badge. Confirm your details to get verified and protect your brand.";

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: {
    default: TITLE,
    template: `%s · ${TITLE}`,
  },
  description: DESCRIPTION,
  applicationName: TITLE,
  keywords: ["Meta Verified", "verified badge", "Facebook page verification", "Instagram verification"],
  openGraph: {
    type: "website",
    siteName: TITLE,
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-static";
export const revalidate = false;

const RootLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body
        className={`${robotoSans.variable} ${robotoMono.variable} antialiased`}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
};

export default RootLayout;
