"use client";

import "./globals.css";
import { Button } from "@/components/ui/Button";

/** Last-resort boundary when the root layout itself fails. Renders its own document. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;
  return (
    <html lang="en">
      <body className="flex min-h-full flex-col bg-night font-sans text-ink">
        <title>Something went wrong · AIDIS</title>
        <main className="container-site flex flex-col items-start gap-6 py-16 md:py-24">
          <h1 className="text-h1 text-ink">This page couldn’t load</h1>
          <div className="flex flex-col gap-2">
            <p className="measure text-lead text-muted">
              It’s a problem on our side. Please try again in a moment.
            </p>
            {digest && <p className="font-mono text-meta text-faint">Error reference: {digest}</p>}
          </div>
          <Button size="lg" className="mt-2" onClick={() => retry()}>
            Try again
          </Button>
        </main>
      </body>
    </html>
  );
}
