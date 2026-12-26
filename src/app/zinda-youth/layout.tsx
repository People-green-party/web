import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Zinda Youth",
  description: "Explore the party’s youth programme and ways to take part.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
