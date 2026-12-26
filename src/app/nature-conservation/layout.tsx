import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nature Conservation",
  description: "Learn about the party’s plans for protecting natural resources.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
