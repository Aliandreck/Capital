import type { Metadata } from "next";

import { MarketsView } from "@/components/dashboard/markets-view";

export const metadata: Metadata = {
  title: "Markets",
  description:
    "Live demo quotes for 12 forex and metals instruments with spreads in pips.",
};

export default function MarketsPage() {
  return <MarketsView />;
}