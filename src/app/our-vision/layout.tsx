import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Our Vision",
  description: "Explore the principles and priorities of the Indian Peoples Green Party.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
