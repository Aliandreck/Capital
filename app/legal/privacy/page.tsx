import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How the Xelon Market demo handles your data.",
};

export default function PrivacyPage() {
  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <p className="eyebrow">Legal</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Privacy policy
        </h1>
        <p className="text-sm text-muted-foreground">
          Last updated 29 November 2026
        </p>
      </header>

      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            What we store
          </h2>
          <p>
            When you create an account we store your email address and, if you
            provide it, your name and country. Passwords are hashed by our
            authentication provider and are never visible to us.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            Local browser data
          </h2>
          <p>
            Your demo balance, open and closed positions, transactions,
            favourites, and notification read state are kept in your
            browser&apos;s local storage. Clearing site data resets the demo
            account.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            How we use data
          </h2>
          <p>
            We use your account details only to sign you in and to show your
            profile. We do not sell personal data, run advertising trackers, or
            share information with third parties for marketing.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            Third-party services
          </h2>
          <p>
            Authentication is handled by Supabase. When live market data is
            enabled, quotes and news are fetched from the configured
            providers. Contact messages may be delivered through an email
            provider.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            Your choices
          </h2>
          <p>
            You can update your profile in the dashboard settings or request
            deletion of your account by contacting us via the{" "}
            <Link
              href="/legal/contact"
              className="font-medium text-brand hover:text-brand/80"
            >
              contact form
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}