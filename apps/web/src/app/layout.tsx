import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import FloatingQuickChat from "@/components/marketing/FloatingQuickChat";
import { OfflineStatusIndicator } from "@/components/offline/OfflineStatusIndicator";

const baseballClubLogo = localFont({
  src: "../fonts/BaseballClubSolid.otf",
  variable: "--font-logo",
  weight: "400",
  display: "swap",
});

const archivoBold = localFont({
  src: [
    { path: "../fonts/Archivo-Bold.ttf", weight: "400", style: "normal" },
    { path: "../fonts/Archivo-Bold.ttf", weight: "500", style: "normal" },
    { path: "../fonts/Archivo-Bold.ttf", weight: "600", style: "normal" },
    { path: "../fonts/Archivo-Bold.ttf", weight: "700", style: "normal" },
    { path: "../fonts/Archivo-Bold.ttf", weight: "800", style: "normal" },
    { path: "../fonts/Archivo-Bold.ttf", weight: "900", style: "normal" },
    { path: "../fonts/Archivo-BoldItalic.ttf", weight: "700", style: "italic" },
  ],
  variable: "--font-archivo",
  display: "swap",
});

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://edvouralearninghub.com";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "Edvoura Learning Hub | Global K-12 Online Tutoring & Academic Mastery",
    template: "%s | Edvoura Learning Hub",
  },
  description:
    "Edvoura is the premier global online tutoring platform trusted by international and diaspora families across the UK, US, Canada, Uzbekistan, Russia, China, Japan, UAE, and Nigeria. Connect with certified 1-on-1 elementary and secondary tutors starting from $20/session across Cambridge Primary & IGCSE, IB, Singapore Math, US Common Core, and WAEC curricula.",
  keywords: [
    // Global, Uzbekistan, Russia & Diaspora Corridors (GEO / AEO)
    "online tutoring international students",
    "online tutoring Uzbekistan Tashkent",
    "Cambridge English tutor Uzbekistan Tashkent",
    "Primary math tutor Tashkent Samarkand",
    "online tutoring Russia CIS English medium",
    "1 on 1 primary tutor Uzbekistan $20",
    "international school online tutor Tashkent",
    "English online tutor Japan Tokyo expat",
    "K-12 online tutoring China Shanghai Beijing",
    "Cambridge IGCSE online tutoring Russia",
    "Nigerian diaspora online tutoring UK",
    "US Common Core math tutor Canada US",
    "International Baccalaureate IB online tutor",
    "Singapore math Olympiad problem solving",
    "WAEC JAMB past questions practice online",
    "certified virtual tutors Grades 1-6 elementary",
    "EYFS nursery preschool early years online",
    "Edvoura Learning Hub",
    "EdTech global tutoring platform",
  ],
  authors: [{ name: "Edvoura Learning Hub", url: baseUrl }],
  creator: "Edvoura Learning Hub",
  publisher: "Edvoura",
  alternates: {
    canonical: baseUrl,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Edvoura Learning Hub | Global K-12 Online Tutoring & Academic Mastery",
    description:
      "Elite 1-on-1 tutoring starting at $20/session. Certified educators for Cambridge Primary & IGCSE, IB, Singapore Math, US Common Core, and WAEC across Uzbekistan, Russia, UK, US, Canada, China, Japan & Nigeria.",
    url: baseUrl,
    siteName: "Edvoura Learning Hub",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/og-card.svg",
        width: 1200,
        height: 630,
        alt: "Edvoura Learning Hub — 1-on-1 Online Tutoring for Global & Diaspora Families",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Edvoura Learning Hub | Global K-12 Online Tutoring & Academic Mastery",
    description:
      "Elite 1-on-1 tutoring starting at $20/hr. Supporting UK, US, Canadian, Asian, and African curricula with interactive whiteboards and 300,000+ practice questions.",
    creator: "@edvoura",
    images: ["/og-card.svg"],
  },
  other: {
    // LinkedIn & Professional Web Previews
    "linkedin:owner": "https://www.linkedin.com/company/edvoura",
    "og:see_also": "https://www.linkedin.com/company/edvoura",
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

// Rich Entity Graph for Generative Engine Optimization (GEO) & Answer Engine Optimization (AEO)
const jsonLdGraph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "EducationalOrganization",
      "@id": `${baseUrl}/#organization`,
      name: "Edvoura Learning Hub",
      url: baseUrl,
      logo: `${baseUrl}/icon.svg`,
      description:
        "Premier global online tutoring and learning platform providing 1-on-1 live lessons, international curriculum mastery, and digital classroom tools for K-12 students worldwide.",
      foundingDate: "2024",
      areaServed: [
        { "@type": "Country", name: "Uzbekistan" },
        { "@type": "City", name: "Tashkent" },
        { "@type": "City", name: "Samarkand" },
        { "@type": "Country", name: "Japan" },
        { "@type": "City", name: "Tokyo" },
        { "@type": "City", name: "Yokohama" },
        { "@type": "Country", name: "China" },
        { "@type": "City", name: "Shanghai" },
        { "@type": "City", name: "Beijing" },
        { "@type": "Country", name: "South Korea" },
        { "@type": "City", name: "Seoul" },
        { "@type": "City", name: "Incheon" },
        { "@type": "Country", name: "Canada" },
        { "@type": "City", name: "Toronto" },
        { "@type": "City", name: "Vancouver" },
        { "@type": "Country", name: "United Arab Emirates" },
        { "@type": "City", name: "Dubai" },
        { "@type": "City", name: "Abu Dhabi" },
        { "@type": "Country", name: "United Kingdom" },
        { "@type": "Country", name: "United States" },
        { "@type": "Country", name: "Russia" },
        { "@type": "Country", name: "Nigeria" },
        { "@type": "Country", name: "Australia" },
        { "@type": "Country", name: "Singapore" },
        { "@type": "Country", name: "Germany" },
        { "@type": "Country", name: "France" },
        { "@type": "Country", name: "Ghana" },
      ],
      knowsAbout: [
        "Cambridge Assessment International Education (CIE / IGCSE)",
        "International Baccalaureate (IB PYP, MYP & DP)",
        "British National Curriculum (Key Stages 1-4 & GCSE)",
        "US Common Core State Standards (K-12)",
        "West African Examinations Council (WAEC & NECO)",
        "Singapore Mathematics & Global Olympiad Problem Solving",
        "Early Years Foundation Stage (EYFS)",
        "Multilingual Literacy & Open Storybooks",
        "STEM Education and Mental Mathematics",
      ],
      priceRange: "$20 - $30 per hour",
      sameAs: [
        "https://www.linkedin.com/company/edvoura",
        "https://twitter.com/edvoura",
        "https://facebook.com/edvoura",
        "https://instagram.com/edvoura",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${baseUrl}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "Does Edvoura provide online tutoring in Uzbekistan, Russia, and Central Asia?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Edvoura connects international and bilingual families across Tashkent, Samarkand, Moscow, and Central Asia with certified 1-on-1 online tutors specializing in Cambridge Primary, Singapore Math, English phonics, and international school curricula starting from $20 per session.",
          },
        },
        {
          "@type": "Question",
          name: "Can international families in China, Japan, Russia, Uzbekistan, the UK, and the US use Edvoura?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Edvoura is built for international, expat, and diaspora families worldwide. Our certified bilingual and English-medium tutors accommodate time zones across Asia (JST, CST), Europe/UK (MSK, GMT/BST), North America (EST, CST, PST), and Africa (WAT).",
          },
        },
        {
          "@type": "Question",
          name: "Which international curricula does Edvoura support?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Edvoura supports Cambridge IGCSE, International Baccalaureate (IB), British National Curriculum (Key Stages 1-4 & GCSE), US Common Core (Grades 1-12), Singapore Math, and West African WAEC/JAMB standards.",
          },
        },
        {
          "@type": "Question",
          name: "How much does online tutoring cost on Edvoura?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Edvoura tutoring plans start at $20 per session for 1-on-1 tutoring ($25/hr for Growth, $30/hr for Elite Exam Prep). This provides top-tier certified educators and interactive digital whiteboards with transparent per-session pricing at 50% to 70% below local tutoring rates in Tokyo, London, New York, or Shanghai.",
          },
        },
        {
          "@type": "Question",
          name: "How do lessons take place on Edvoura?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Lessons take place in real-time inside the Edvoura Classroom Hub, featuring live HD video, the interactive EDVOURA Whiteboard, individual student seat-work desks, PDF annotation, and recorded sessions for parent review.",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${baseballClubLogo.variable} ${archivoBold.variable} h-full`}
      data-scroll-behavior="smooth"
    >
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="theme-color" content="#F5C518" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Edvoura" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
        />
      </head>
      <body suppressHydrationWarning className="min-h-full flex flex-col antialiased">
        {children}
        <FloatingQuickChat />
        <OfflineStatusIndicator />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').catch(function(err) {
                    console.log('PWA ServiceWorker registration failed: ', err);
                  });
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
