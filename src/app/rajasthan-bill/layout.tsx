import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "New Rajasthan Bill",
  description: "Explore the proposed New Rajasthan Bill and its aims.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
