/**
 * @file The app's last-resort error page (Next.js global-error boundary).
 *
 * What it does: shows a plain "This page couldn't load" screen with an error
 * reference and a "Try again" button.
 *
 * Why it exists: when the root layout itself fails, no normal layout or error
 * page can render, so this file brings its own <html> and <body>.
 */
"use client";

import "./globals.css";
import { Button } from "@/components/ui/Button";

/**
 * Renders the global error screen.
 *
 * Input: `error`, the thrown error; `retry`, a function that tries rendering again.
 * Output: a complete HTML document with the message, the error digest (if
 * any) and a retry button.
 *
 * Why: last-resort boundary when the root layout itself fails. Renders its own
 * document. The tab title is set with a <title> tag because this client
 * boundary cannot export metadata. The digest lets staff match the visitor's report to server logs
 * without showing any internal details.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  // Next.js attaches a short `digest` id to server errors; show it if present.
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
