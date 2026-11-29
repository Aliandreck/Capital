import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "Terms of use for the Xelon Market demo trading prototype.",
};

export default function TermsPage() {
  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <p className="eyebrow">Legal</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Terms of use
        </h1>
        <p className="text-sm text-muted-foreground">
          Last updated 29 November 2026
        </p>
      </header>

      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            1. A demo product
          </h2>
          <p>
            Xelon Market is a frontend prototype. Balances, positions, prices,
            deposits, and withdrawals are simulated and stored in your
            browser. No real money moves, no orders are routed to any market,
            and no brokerage services are provided.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            2. Accounts
          </h2>
          <p>
            You are responsible for keeping your login credentials secure and
            for the activity that happens under your account. You must be at
            least 18 years old to create an account.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            3. Market data
          </h2>
          <p>
            Quotes are generated or relayed for demonstration purposes and may
            be delayed, incomplete, or inaccurate. Nothing on this site is
            investment advice or a recommendation to trade.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            4. Acceptable use
          </h2>
          <p>
            Do not attempt to disrupt the service, access other users&apos;
            data, or use the site for unlawful purposes. We may suspend
            accounts that violate these terms.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            5. Liability
          </h2>
          <p>
            The service is provided &quot;as is&quot; without warranties of any
            kind. To the maximum extent permitted by law, we are not liable for
            any loss arising from use of the prototype.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            6. Contact
          </h2>
          <p>
            Questions about these terms?{" "}
            <Link
              href="/legal/contact"
              className="font-medium text-brand hover:text-brand/80"
            >
              Get in touch
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}