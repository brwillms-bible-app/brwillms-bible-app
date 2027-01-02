import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond } from "next/font/google";
import Link from "next/link";
import { MainNav } from "@/components/MainNav";
import { WideLeftBar } from "@/components/WideLeftBar";
import "./globals.css";
import "./friday-fixes.css";
import "./resume-option-b.css";
import "./home-continue.css";
import "./book-switcher.css";
import "./trivia.css";
import "./floating-play.css";
import "./ten-commandments.css";
import "./ultrawide.css";
import "./bundle-qa-fixes.css";
import "./link-affordance.css";
import "./onboarding.css";
import "./escape-links.css";
import "./inline-scene-headings.css";
import "./verse-jump.css";
import "./on-your-mind.css";
import "./topics.css";
import "./tablet-layout.css";
import { FloatingPlayControl } from "@/components/FloatingPlayControl";
import { ReturnOriginKeeper } from "@/components/ReturnOriginKeeper";
import "./back-navigation.css";
import "./map-dashboard.css";
import "./bundle1-ux.css";
import "./bundle2-bigscreen.css";
import "./dashboard-redesign.css";
import "./phone-production-scope.css";
import "./wide-left-panel.css";
import "./expand-mark.css";
import "./home-onescreen.css";
import "./wide-left-nav.css";
import "./button-colors.css";
import "./reader-scene-cards.css";
import "./explore-onescreen.css";
import "./emmaus-mark.css";
import "./framed-parchment.css";
import "./offline.css";
import "./go-deeper.css";
import "./scene-onescreen.css";
import { EmmausMark } from "@/components/EmmausMark";
import { SettingsMenu } from "@/components/SettingsMenu";
import { ResetToast } from "@/components/ResetToast";
import { ApplySettings } from "@/components/ApplySettings";
import { SetPalette } from "@/components/SetPalette";
import { DEFAULT_PALETTE } from "@/lib/palette";
import { EsvNotice } from "@/components/EsvNotice";
import { AnalyticsRoot } from "@/components/analytics/AnalyticsRoot";
import { ResumeLaunch } from "@/components/ResumeLaunch";
import { meetJesusBootScript } from "@/lib/meetJesusProgress";
import { ReviewTour } from "@/components/ReviewTour";
import { BookSwitcherHost, HeaderWalkingThrough, WalkingThroughProvider } from "@/components/book/WalkingThrough";
import { builtBookSlugs, switcherGroups } from "@/lib/bookSwitcher";
import { VerseJumpProvider, VerseJumpTrigger } from "@/components/VerseJump";
import { getActiveProvider } from "@/lib/scripture/registry";
import { OfflineKeeper } from "@/components/offline/OfflineKeeper";

const displaySerif = Cormorant_Garamond({
  weight: "600",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-emmaus-display",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets env(safe-area-inset-*) report the iPhone status bar and home indicator, so we can keep content clear of them.
  viewportFit: "cover",
};

export const metadata: Metadata = {
  applicationName: "Emmaus",
  title: {
    default: "Emmaus",
    template: "%s · Emmaus",
  },
  description: "Your Journey with God",
  openGraph: {
    siteName: "Emmaus",
    title: "Emmaus",
    description: "Your Journey with God",
  },
  twitter: {
    card: "summary",
    title: "Emmaus",
    description: "Your Journey with God",
  },
  appleWebApp: {
    capable: true,
    title: "Emmaus",
    statusBarStyle: "default",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const provider = getActiveProvider();
  const bookGroups = switcherGroups();
  return (
    <html lang="en" data-palette="clay" className={displaySerif.variable} suppressHydrationWarning>
      <body>
        <a href="#main-content" className="skip-link" data-testid="skip-to-content">
          Skip to content
        </a>
        <AnalyticsRoot />
        <ReturnOriginKeeper />
        <OfflineKeeper />
        <ResumeLaunch />
        {/* Home: hide a finished Meet Jesus block before first paint (Barry, Dec 21, 2026). */}
        <script dangerouslySetInnerHTML={{ __html: meetJesusBootScript() }} />
        <ReviewTour />
        <SetPalette palette={DEFAULT_PALETTE} />
        <ApplySettings />
        <ResetToast />
        <WalkingThroughProvider>
        <VerseJumpProvider built={builtBookSlugs()}>
        <BookSwitcherHost groups={bookGroups}>
        <WideLeftBar />
        <header className="topbar">
          <div className="brand">
            <Link href="/" className="logo" aria-label="Emmaus, Your Journey with God">
              <EmmausMark kind="topbar" />
              <span className="emmaus-logo-text">
                <span className="logo-name">Emmaus</span>
                <span className="logo-tagline">Your Journey with God</span>
              </span>
            </Link>
            <HeaderWalkingThrough />
          </div>
          <MainNav jump={<VerseJumpTrigger />} />
          <SettingsMenu />
        </header>
        <main id="main-content" tabIndex={-1}>{children}</main>
        </BookSwitcherHost>
        </VerseJumpProvider>
        </WalkingThroughProvider>
        <FloatingPlayControl />
        <footer className="footer">
          {provider.id === "esv" ? (
            <>
              {/* ESV active: notice on every page so it is visible wherever ESV text or audio can appear. */}
              <EsvNotice />
              <p className="fineprint">
                Scripture is fetched live from the ESV API for each scene and is never stored.
              </p>
            </>
          ) : (
            <p className="fineprint provider-badge">
              Scripture source: {provider.name}. {provider.attribution}
            </p>
          )}
          <p className="fineprint">
            Free for personal use, with no ads.
          </p>
          <p className="fineprint footer-copyright">
            © 2026 Barry Williams · <Link href="/copyright">Copyright &amp; Terms</Link>
          </p>
        </footer>
      </body>
    </html>
  );
}
