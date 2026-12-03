import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import {
  AdminDepositsView,
  type AdminDepositRow,
} from "@/components/admin/admin-deposits-view";
import { getSupabaseEnv } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Manual deposits",
  description: "Review and approve manual M-Pesa till deposits.",
};

type DepositRecord = {
  id: string;
  user_id: string;
  amount: number | string;
  credit_amount: number | string;
  mpesa_receipt: string;
  status: "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  created_at: string;
  processed_at: string | null;
};

export default async function AdminDepositsPage() {
  if (!getSupabaseEnv()) {
    redirect("/dashboard");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin/deposits");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.is_admin !== true) {
    redirect("/dashboard");
  }

  const { data } = await supabase
    .from("manual_deposits")
    .select(
      "id, user_id, amount, credit_amount, mpesa_receipt, status, rejection_reason, created_at, processed_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  const deposits = (data ?? []) as DepositRecord[];

  const userIds = Array.from(new Set(deposits.map((row) => row.user_id)));
  const emails = new Map<string, string>();
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, email")
      .in("id", userIds);
    (profiles ?? []).forEach((row) => {
      if (row.email) {
        emails.set(row.id as string, row.email as string);
      }
    });
  }

  const rows: AdminDepositRow[] = deposits.map((row) => ({
    id: row.id,
    email: emails.get(row.user_id) ?? "Unknown user",
    amountKes: Number(row.amount),
    creditUsd: Number(row.credit_amount),
    receipt: row.mpesa_receipt,
    status: row.status,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
    processedAt: row.processed_at,
  }));

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to dashboard
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl border border-primary/30 bg-primary/10 text-brand">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Manual deposits
            </h1>
            <p className="text-[12px] text-muted-foreground">
              Approve till payments only after you find the matching M-Pesa
              receipt in your statement.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <AdminDepositsView rows={rows} />
        </div>
      </div>
    </div>
  );
}
