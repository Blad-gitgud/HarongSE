"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BedDouble, MapPin, Search, ShieldCheck } from "lucide-react";
import { Button, Card, Input } from "@/components/ui";
import { useAppState } from "@/components/ui/AppState";

const FEATURES = [
  {
    icon: Search,
    title: "One searchable place",
    description: "Browse student housing with the details that matter most.",
  },
  {
    icon: MapPin,
    title: "Map near NCF",
    description: "Find places on familiar streets close to campus.",
  },
  {
    icon: BedDouble,
    title: "Roommate matching",
    description: "Find potential roommates through shared living habits.",
  },
];

export default function Home() {
  const router = useRouter();
  const { setRole } = useAppState();
  const signInAs = (role: "student" | "owner") => {
    setRole(role);
    router.push(role === "student" ? "/listings" : "/dashboard");
  };

  return (
    <main>
      <section className="hero">
        <div className="hero-pattern" aria-hidden="true" />
        <div className="hero-content">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-mark" /> Made for NCF students</p>
            <h1>Find a place to call <span>home.</span></h1>
            <p className="hero-description">
              Discover student-friendly housing and future roommates around Naga City.
              Start with a better way to find your next place.
            </p>
            <form
              className="hero-search"
              onSubmit={(event) => {
                event.preventDefault();
                const formData = new FormData(event.currentTarget);
                const query = String(formData.get("search") ?? "").trim();
                router.push(query ? `/listings?q=${encodeURIComponent(query)}` : "/listings");
              }}
            >
              <Search size={20} aria-hidden="true" />
              <Input
                id="hero-search"
                name="search"
                label="Search by place or street"
                placeholder="Search a place or street"
              />
              <Button type="submit">Find a place <ArrowRight size={17} /></Button>
            </form>
            <div className="hero-actions">
              <Button onClick={() => signInAs("student")}>Log in as Student</Button>
              <Button variant="outline" onClick={() => signInAs("owner")}>Log in as Owner</Button>
              <span className="no-auth-note"><ShieldCheck size={15} /> Demo only · no real account</span>
            </div>
            <p className="hero-register-link">Want a local demo profile? <Link href="/register">Create one here</Link>.</p>
          </div>
          <div className="hero-aside" aria-label="Housing near NCF">
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />
            <div className="hero-house">
              <div className="hero-house-sun" />
              <div className="hero-house-roof" />
              <div className="hero-house-body">
                <div className="hero-house-window" />
                <div className="hero-house-door" />
              </div>
              <span className="hero-label label-top"><MapPin size={14} /> Near NCF</span>
              <span className="hero-label label-bottom"><span className="status-dot" /> Student-ready stays</span>
            </div>
          </div>
        </div>
      </section>
      <section className="features-section content-container" id="features">
        <div className="section-heading">
          <p className="eyebrow">A simpler start</p>
          <h2>Make your next move feel easier.</h2>
        </div>
        <div className="feature-grid">
          {FEATURES.map(({ icon: Icon, title, description }, index) => (
            <Card className="feature-card" key={title}>
              <span className="feature-icon"><Icon size={21} aria-hidden="true" /></span>
              <span className="feature-index">0{index + 1}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </Card>
          ))}
        </div>
        <div className="landing-browse-cta">
          <div>
            <h2>Ready to find your place?</h2>
            <p>Explore sample listings and compare a few options.</p>
          </div>
          <Link className="button button-outline" href="/listings">Browse places <ArrowRight size={16} /></Link>
        </div>
      </section>
    </main>
  );
}
