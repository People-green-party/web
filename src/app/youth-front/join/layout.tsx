import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Zinda Youth Registration",
  description: "Apply to join Zinda Youth and choose how to participate.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
