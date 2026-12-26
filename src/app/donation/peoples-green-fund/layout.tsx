import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "People’s Green Fund",
  description: "Learn how the People’s Green Fund supports the party’s work.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
