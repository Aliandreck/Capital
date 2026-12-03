"use client";

import { useActionState, useEffect, useRef } from "react";
import { LoaderCircle, Send } from "lucide-react";
import { toast } from "sonner";

import { submitContact, type ContactFormState } from "@/app/legal/contact/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ContactFormState = { status: "idle", message: "" };

const textareaClasses =
  "flex min-h-[140px] w-full rounded-xl border border-line bg-panel-soft px-3.5 py-3 text-sm text-foreground shadow-sm transition-colors placeholder:text-muted-foreground/70 hover:border-line/80 focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-loss/70";

export function ContactForm() {
  const [state, formAction, pending] = useActionState(
    submitContact,
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const lastStatus = useRef(state.status);

  useEffect(() => {
    if (state.status === lastStatus.current) {
      return;
    }
    lastStatus.current = state.status;

    if (state.status === "success") {
      toast.success("Message sent", { description: state.message });
      formRef.current?.reset();
    } else if (state.status === "error" && !state.fieldErrors) {
      toast.error("Message not sent", { description: state.message });
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="contact-name">Name</Label>
          <Input
            id="contact-name"
            name="name"
            autoComplete="name"
            placeholder="Jane Trader"
            aria-invalid={Boolean(state.fieldErrors?.name)}
            aria-describedby={
              state.fieldErrors?.name ? "contact-name-error" : undefined
            }
            disabled={pending}
          />
          {state.fieldErrors?.name ? (
            <p
              id="contact-name-error"
              className="text-xs text-loss"
              role="alert"
            >
              {state.fieldErrors.name}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="contact-email">Email</Label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(state.fieldErrors?.email)}
            aria-describedby={
              state.fieldErrors?.email ? "contact-email-error" : undefined
            }
            disabled={pending}
          />
          {state.fieldErrors?.email ? (
            <p
              id="contact-email-error"
              className="text-xs text-loss"
              role="alert"
            >
              {state.fieldErrors.email}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-message">Message</Label>
        <textarea
          id="contact-message"
          name="message"
          placeholder="How can we help?"
          className={textareaClasses}
          aria-invalid={Boolean(state.fieldErrors?.message)}
          aria-describedby={
            state.fieldErrors?.message ? "contact-message-error" : undefined
          }
          disabled={pending}
        />
        {state.fieldErrors?.message ? (
          <p id="contact-message-error" className="text-xs text-loss" role="alert">
            {state.fieldErrors.message}
          </p>
        ) : null}
      </div>

      {state.status === "success" ? (
        <p
          className="rounded-lg border border-brand/25 bg-brand/10 px-3 py-2 text-xs text-brand"
          role="status"
        >
          {state.message}
        </p>
      ) : null}

      <Button type="submit" className="h-11 w-full sm:w-auto" disabled={pending}>
        {pending ? (
          <>
            <LoaderCircle className="animate-spin" aria-hidden="true" />
            Sending…
          </>
        ) : (
          <>
            Send message
            <Send aria-hidden="true" />
          </>
        )}
      </Button>
    </form>
  );
}