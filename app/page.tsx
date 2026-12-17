import Link from "next/link";
import AsciiOcean from "@/components/AsciiOcean";
import ContributionCalendar from "@/components/ContributionCalendar";
import { profile } from "@/lib/data";

export default function Home() {
  return (
    <main className="ocean-home">
      <AsciiOcean />
      <div className="home-information">
        <div className="personal-intro">
          <h1>i’m kritin<span>.</span></h1>
          <p>cs student @ stevens institute of technology,</p>
          <p className="intro-detail">incoming SDE @ Amazon (Winter 2026)</p>
          <p className="intro-detail">incoming business &amp; technology associate consultant intern @ ZS (Summer 2027)</p>
          <div className="hero-links"><Link href="/projects" className="text-link">my work ↗</Link><a href={profile.links.github} target="_blank" rel="noreferrer">github ↗</a><a href={profile.links.linkedin} target="_blank" rel="noreferrer">linkedin ↗</a><a href={`mailto:${profile.email}`}>email ↗</a></div>
        </div>
      </div>
      <ContributionCalendar />
    </main>
  );
}
