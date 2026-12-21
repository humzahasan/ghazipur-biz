import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { steps } from "@/components/pacers/steps";
import { site } from "@/content/site";
import { SiteCard, ogSize } from "@/lib/og";
import { getPostSlugs } from "@/lib/posts";

export const alt = "Humza Hasan, writing";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return getPostSlugs().map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export default async function Image({ params }: Props) {
  const { slug } = await params;
  // Posts get the site card unless they have their own design below.
  if (slug !== "pacers") return new ImageResponse(<SiteCard />, size);
  const font = (file: string) => readFile(join(process.cwd(), "node_modules/geist/dist/fonts/geist-sans", file));
  const [regular, bold] = await Promise.all([font("Geist-Regular.ttf"), font("Geist-Bold.ttf")]);
  return new ImageResponse(<PacersCard />, {
    ...size,
    fonts: [
      { name: "Geist", data: regular, weight: 400, style: "normal" },
      { name: "Geist", data: bold, weight: 700, style: "normal" },
    ],
  });
}

const lime = "#c6f432";
const ink = "#0b0d10";
const muted = "#9aa4b0";

// PACERS: six letter tiles. Filled tiles are the AI's steps, outlined tiles are yours.
function PacersCard() {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: ink,
        color: "#e8eaed",
        backgroundImage: "radial-gradient(circle at 90% 0%, rgba(198,244,50,0.16), transparent 50%)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, letterSpacing: 2 }}>
        <div style={{ display: "flex", color: lime, fontWeight: 700 }}>FRAMEWORK · AI CODING WORKFLOW</div>
        <div style={{ display: "flex", color: muted }}>{site.name.toUpperCase()}</div>
      </div>

      <div style={{ display: "flex", gap: 18 }}>
        {steps.map((step) => {
          const ai = step.who === "ai";
          return (
            <div key={step.key} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 160 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 160,
                  height: 160,
                  borderRadius: 24,
                  fontSize: 112,
                  fontWeight: 700,
                  background: ai ? lime : "transparent",
                  color: ai ? ink : lime,
                  border: `4px solid ${lime}`,
                }}
              >
                {step.key}
              </div>
              <div style={{ display: "flex", fontSize: 28, fontWeight: 700, marginTop: 16 }}>{step.name}</div>
              <div style={{ display: "flex", fontSize: 20, color: muted, marginTop: 4 }}>{ai ? "AI" : "you"}</div>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 48, fontWeight: 700, letterSpacing: -1 }}>
          A framework for building features with AI
        </div>
        <div style={{ display: "flex", fontSize: 26, color: muted, marginTop: 12 }}>
          One planner, one builder, one reviewer, and you in between.
        </div>
      </div>
    </div>
  );
}
