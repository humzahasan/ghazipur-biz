import type { Metadata } from "next";
import Image from "next/image";
import { JsonLd } from "@/components/JsonLd";
import { BorderBeam } from "@/components/magicui/BorderBeam";
import { ScrollMotion } from "@/components/motion/ScrollMotion";
import { site, timeline } from "@/content/site";
import { personSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "About",
  description: `About ${site.name}: frontend engineer from India, 8+ years from TCS to a Sequoia-backed startup to Publicis Sapient.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          url: `${site.url}/about`,
          // Google needs the Person itself here, not just a reference to the one on the home page.
          mainEntity: (({ "@context": _, ...person }) => person)(personSchema),
        }}
      />
      <section className="container page-head">
        <p className="eyebrow">About</p>
        <h1>I&apos;m {site.name}.</h1>
        <p>I build the parts of the web people actually touch. Mostly in React, always in TypeScript.</p>
      </section>

      <section className="container about-grid">
        <div className="prose">
          <p>
            I started out at TCS in 2018, working on banking platforms for a global US bank and a Nordic bank: Angular and
            TypeScript for one, JavaScript, Bootstrap and server-side templates for the other. Big codebases, strict reviews, real money moving through every click. It taught me to care about the boring
            stuff: tests, types, and code someone else can read at 2am.
          </p>
          <p>
            In 2022 I joined the founding team at Seekho.ai, a Sequoia-backed startup. I led the frontend revamp after a brand
            refresh: a new design system, core product modules in React, and moving our Handlebars and Thymeleaf lead
            pages to a hybrid SSR and CSR setup. That&apos;s where React became my main tool, and where I learned to ship
            fast without making a mess.
          </p>
          <p>
            Now I&apos;m a {site.jobTitle} at {site.employer.name}, working with a major US telecom. My days are React, Redux Saga,
            micro-frontends, Module Federation, and helping lots of teams ship into one product without stepping on each other.
          </p>
          <p>
            Outside work I build side projects like <a href="https://querystack.in/">QueryStack</a>,{" "}
            <a href="https://cloudkitchen.humzahasan.in/">Cloud Kitchen</a> and{" "}
            <a href="https://readmegenie.netlify.app/">ReadmeGenie</a>, write on <a href={site.socials.devto}>Dev.to</a> and <a href={site.socials.medium}>Medium</a>,
            and explain how apps like Swiggy and Blinkit work under the hood. I live in {site.location}.
          </p>
        </div>

        <div>
          <div className="portrait" style={{ marginBottom: "var(--space-12)" }}>
            <Image src={site.image.src} alt={site.name} width={site.image.width} height={site.image.height} sizes="320px" />
            <BorderBeam />
          </div>
          <h2 className="eyebrow">Timeline</h2>
          <ol className="timeline">
            {timeline.map((item) => (
              <li key={item.org}>
                <p className="period">{item.period}</p>
                <h3>
                  {item.role}, {item.org}
                </h3>
                <p>{item.note}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <ScrollMotion />
    </>
  );
}
