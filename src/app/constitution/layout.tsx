import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Party Constitution",
  description: "Read highlights from the party constitution, including the preamble, vision and aims.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
