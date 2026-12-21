import { ImageResponse } from "next/og";
import { SiteCard, ogSize } from "@/lib/og";

export const alt = "Humza Hasan, frontend engineer";
export const size = ogSize;
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(<SiteCard />, size);
}
