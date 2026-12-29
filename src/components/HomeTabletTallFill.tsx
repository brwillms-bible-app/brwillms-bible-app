"use client";

import Link from "next/link";
import { choosePlan } from "@/lib/readingPlans";

/**
 * Portrait tablets and rotated tablet-width screens (768-1199px, tall), e.g. 1080x1920 or 1024x1366:
 * the phone-style Home ends well above the bottom. Use the room with reading plans and explore links,
 * side by side. Hidden by CSS on phones and on wide screens.
 */
const PLANS = [
  { id: "gospels-in-30-days", name: "The Gospels", meta: "30 days · 10 min/day" },
  { id: "psalms-of-comfort", name: "Psalms of Comfort", meta: "14 days · 5 min/day" },
  { id: "start-with-john", name: "Start with John", meta: "One chapter a day" },
  { id: "bible-in-a-year", name: "Bible in a Year", meta: "Genesis to Revelation" },
];

const EXPLORE = [
  { href: "/maps?from=home", label: "Maps", note: "See where the stories happened" },
  { href: "/timeline?from=home", label: "Timeline", note: "Follow the Bible's story in order" },
  { href: "/quizzes?from=home", label: "Quizzes", note: "Check what you remember" },
  { href: "/topics?from=home", label: "Subject Guide", note: "Find verses by subject" },
  { href: "/collection?from=home", label: "My Album", note: "Verses and scenes you saved" },
  { href: "/progress?from=home", label: "Progress", note: "See how far you have read" },
];

export function HomeTabletTallFill() {
  return (
    <div className="home-tablet-fill" data-testid="home-tablet-fill">
      <section className="htf-card" aria-labelledby="htf-plans-title">
        <div className="htf-head">
          <h2 id="htf-plans-title" className="htf-title">Reading Plans</h2>
          <Link href="/plans" className="htf-link">See all plans →</Link>
        </div>
        <ul className="htf-plans">
          {PLANS.map((p) => (
            <li key={p.id}>
              <div>
                <strong>{p.name}</strong>
                <span>{p.meta}</span>
              </div>
              <Link href={"/plans/" + p.id} className="htf-btn" onClick={() => choosePlan(p.id)}>Start</Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="htf-card" aria-labelledby="htf-explore-title">
        <div className="htf-head">
          <h2 id="htf-explore-title" className="htf-title">Explore Emmaus</h2>
        </div>
        <ul className="htf-explore">
          {EXPLORE.map((e) => (
            <li key={e.href}>
              <Link href={e.href} className="htf-explore-link">
                <strong>{e.label}</strong>
                <span>{e.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
