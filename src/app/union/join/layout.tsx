import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Union Registration",
  description: "Apply to join a union and verify your mobile number.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
