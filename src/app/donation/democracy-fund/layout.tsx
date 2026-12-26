import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Democracy Fund",
  description: "Learn about the Democracy Fund and how to contribute.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
