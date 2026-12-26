import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Anti-Corruption Initiatives",
  description: "Explore the party’s proposals for transparency and accountability in government.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
