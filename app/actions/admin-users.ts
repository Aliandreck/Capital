"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export type AdminActionResult = { ok: true } | { ok: false; error: string };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mapError(message: string | undefined, fallback: string): string {
  if (!message) {
    return fallback;
  }
  if (message.includes("Access denied")) {
    return "You do not have admin access.";
  }
  return message;
}

export async function adjustUserBalance(input: {
  userId: string;
  amount: number;
  reason: string;
}): Promise<AdminActionResult> {
  if (!UUID_PATTERN.test(input.userId)) {
    return { ok: false, error: "Invalid user." };
  }
  if (!Number.isFinite(input.amount) || input.amount === 0) {
    return { ok: false, error: "Enter a non-zero amount." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_adjust_balance", {
    p_user_id: input.userId,
    p_amount: input.amount,
    p_reason: input.reason,
  });

  if (error) {
    return { ok: false, error: mapError(error.message, "Could not adjust the balance.") };
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return { ok: true };
}

export async function setUserAdmin(input: {
  userId: string;
  isAdmin: boolean;
}): Promise<AdminActionResult> {
  if (!UUID_PATTERN.test(input.userId)) {
    return { ok: false, error: "Invalid user." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_user_admin", {
    p_user_id: input.userId,
    p_is_admin: input.isAdmin,
  });

  if (error) {
    return {
      ok: false,
      error: mapError(error.message, "Could not update admin access."),
    };
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  return { ok: true };
}
