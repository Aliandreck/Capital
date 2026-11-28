"use client";

import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function EmptyIllustration() {
  return (
    <svg
      width="150"
      height="104"
      viewBox="0 0 150 104"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="148"
        height="102"
        rx="14"
        stroke="var(--chart-axis)"
        strokeDasharray="4 6"
      />
      <path
        d="M24 72L52 56L76 62L104 38L126 30"
        stroke="var(--illustration-line)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M24 78L54 64"
        stroke="var(--chart-up)"
        strokeOpacity="0.55"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="3 4"
      />
      <circle
        cx="104"
        cy="38"
        r="4.5"
        fill="var(--chart-up)"
        fillOpacity="0.16"
        stroke="var(--chart-up)"
        strokeOpacity="0.8"
      />
      <circle cx="76" cy="62" r="2" fill="var(--chart-down)" fillOpacity="0.6" />
      <line
        x1="20"
        y1="86"
        x2="130"
        y2="86"
        stroke="var(--chart-axis)"
        strokeDasharray="2 6"
      />
    </svg>
  );
}

export function OpenPositions() {
  function openDemoTrade() {
    toast("Demo only — order execution not enabled yet", {
      description: "Positions stay empty in this prototype.",
    });
  }

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex-row items-start justify-between space-y-0 pb-4">
        <div className="space-y-1">
          <CardTitle>Open positions</CardTitle>
          <CardDescription className="text-xs">
            Demo account · 0 positions
          </CardDescription>
        </div>
        <Badge variant="outline" className="text-[9px]">
          None
        </Badge>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col items-center justify-center px-6 pb-8 pt-2 text-center">
        <EmptyIllustration />
        <p className="mt-5 text-sm font-medium">No open positions</p>
        <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-muted-foreground">
          Trades you open in the demo will appear here with live profit and
          loss.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-5"
          onClick={openDemoTrade}
        >
          Open demo trade
        </Button>
      </CardContent>
    </Card>
  );
}