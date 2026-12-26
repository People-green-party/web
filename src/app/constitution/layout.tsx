import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Party Constitution",
  description: "Read the preamble, vision and aims, or download the complete 27-page Constitution and Rules of the Indian Peoples Green Party in English.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
