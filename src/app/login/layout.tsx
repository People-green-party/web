import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Member Login",
  description: "Log in to the member dashboard using your mobile number.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
