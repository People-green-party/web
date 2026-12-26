import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Become a Member",
  description: "Register to become a member of the Indian Peoples Green Party.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
