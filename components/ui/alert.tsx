import { CircleCheck, CircleExclamationPoint, Info } from "lucide-react";

import { cn } from "@/lib/utils";

type AlertVariant = "error" | "info" | "success";

const variantStyles: Record<AlertVariant, string> = {
  error: "border-loss/25 bg-loss/[0.07] text-loss",
  info: "border-primary/25 bg-primary/[0.06] text-primary",
  success: "border-brand/25 bg-brand/[0.07] text-brand",
};

const icons = {
  error: CircleExclamationPoint,
  info: Info,
  success: CircleCheck,
} as const;

type AlertProps = {
  variant?: AlertVariant;
  children: React.ReactNode;
  className?: string;
  role?: "alert" | "status";
};

export function Alert({
  variant = "error",
  children,
  className,
  role = "alert",
}: AlertProps) {
  const Icon = icons[variant];

  return (
    <div
      role={role}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm leading-relaxed",
        variantStyles[variant],
        className,
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="text-foreground/90">{children}</div>
    </div>
  );
}