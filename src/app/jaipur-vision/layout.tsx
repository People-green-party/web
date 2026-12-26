import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Jaipur Vision",
  description: "Explore proposals for the future of Jaipur.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
