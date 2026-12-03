"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle, X } from "lucide-react";
import { toast } from "sonner";

import { approveDeposit, rejectDeposit } from "@/app/actions/manual-deposit";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatKes } from "@/lib/currency";
import { formatMoney } from "@/lib/utils";

export type AdminDepositRow = {
  id: string;
  email: string;
  amountKes: number;
  creditUsd: number;
  receipt: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  createdAt: string;
  processedAt: string | null;
};

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatWhen(value: string | null): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

export function AdminDepositsView({ rows }: { rows: AdminDepositRow[] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminDepositRow | null>(null);

  const pending = rows.filter((row) => row.status === "pending");
  const processed = rows.filter((row) => row.status !== "pending");

  async function handleApprove(row: AdminDepositRow) {
    setPendingId(row.id);
    const result = await approveDeposit(row.id);
    setPendingId(null);

    if (!result.ok) {
      toast.error("Approval failed", { description: result.error });
      return;
    }

    toast.success("Deposit approved", {
      description: `${row.email} credited ${formatMoney(row.creditUsd)}.`,
    });
    startTransition(() => router.refresh());
  }

  async function handleReject() {
    if (!rejectTarget) {
      return;
    }
    const target = rejectTarget;
    setPendingId(target.id);
    const result = await rejectDeposit(target.id);
    setPendingId(null);
    setRejectTarget(null);

    if (!result.ok) {
      toast.error("Rejection failed", { description: result.error });
      return;
    }

    toast.success("Deposit rejected", {
      description: `${target.receipt} was not credited.`,
    });
    startTransition(() => router.refresh());
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-line bg-panel">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">Pending manual deposits</h2>
            <p className="text-[11px] text-muted-foreground">
              Verify the M-Pesa code, then approve to credit the user&apos;s USD
              balance.
            </p>
          </div>
          <Badge variant={pending.length ? "warning" : "outline"}>
            {pending.length} pending
          </Badge>
        </div>

        {pending.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">
            No pending deposits.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Credits</TableHead>
                  <TableHead>M-Pesa code</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pending.map((row) => {
                  const busy = pendingId === row.id;
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="whitespace-nowrap text-[12px] text-muted-foreground">
                        {formatWhen(row.createdAt)}
                      </TableCell>
                      <TableCell className="text-[12px]">
                        {row.email}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-mono text-[12px] tabular-nums">
                        {formatKes(row.amountKes)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-mono text-[12px] tabular-nums">
                        {formatMoney(row.creditUsd)}
                      </TableCell>
                      <TableCell className="font-mono text-[12px] uppercase tracking-wide">
                        {row.receipt}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleApprove(row)}
                            disabled={busy}
                            aria-busy={busy}
                            className="bg-amber-400 text-black hover:bg-amber-300"
                          >
                            {busy ? (
                              <LoaderCircle
                                className="animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Check aria-hidden="true" />
                            )}
                            Approve
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => setRejectTarget(row)}
                            disabled={busy}
                          >
                            <X aria-hidden="true" />
                            Reject
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-line bg-panel">
        <div className="border-b border-line px-4 py-3">
          <h2 className="text-sm font-semibold">Processed deposits</h2>
        </div>
        {processed.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">
            Nothing processed yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Submitted</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>M-Pesa code</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Processed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {processed.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-nowrap text-[12px] text-muted-foreground">
                      {formatWhen(row.createdAt)}
                    </TableCell>
                    <TableCell className="text-[12px]">{row.email}</TableCell>
                    <TableCell className="whitespace-nowrap text-right font-mono text-[12px] tabular-nums">
                      {formatKes(row.amountKes)}
                    </TableCell>
                    <TableCell className="font-mono text-[12px] uppercase tracking-wide">
                      {row.receipt}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={row.status === "approved" ? "success" : "destructive"}
                        title={row.rejectionReason ?? undefined}
                      >
                        {row.status === "approved" ? "Approved" : "Rejected"}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-[12px] text-muted-foreground">
                      {formatWhen(row.processedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={rejectTarget !== null}
        onOpenChange={(next) => {
          if (!next) {
            setRejectTarget(null);
          }
        }}
        title="Reject this deposit?"
        description={
          rejectTarget
            ? `${formatKes(rejectTarget.amountKes)} from ${rejectTarget.email} · code ${rejectTarget.receipt}. The user will not be credited.`
            : undefined
        }
        confirmLabel="Reject deposit"
        destructive
        loading={pendingId !== null && rejectTarget?.id === pendingId}
        onConfirm={handleReject}
      />
    </div>
  );
}
