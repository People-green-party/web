import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Green Fund",
  description: "Explore the Great Green Wall mission and how to sponsor a plant.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
