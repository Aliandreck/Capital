import type { Metadata } from "next";

import { Navbar } from "@/components/landing/navbar";
import { SiteFooter } from "@/components/landing/site-footer";

export const metadata: Metadata = {
  title: "Legal",
  description: "Xelon Market terms, privacy policy, and contact details.",
};

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main" className="flex-1">
        <div className="container max-w-3xl py-12 sm:py-16">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}