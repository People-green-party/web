import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Party Leadership",
  description: "Meet the leadership and committee members of the Indian Peoples Green Party.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
