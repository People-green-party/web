import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "News and Media",
  description: "Read party news, press releases and media updates.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
