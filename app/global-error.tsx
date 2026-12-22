"use client";

import "./globals.css";

/** Last-resort boundary when the root layout itself fails. Renders its own document. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;
  return (
    <html lang="en">
      <body className="flex min-h-full flex-col bg-night font-sans text-ink">
        <title>Something went wrong · AIDIS</title>
        <main className="container-site py-20">
          <h1 className="text-title-sm font-bold tracking-tight text-white">
            This page couldn’t load
          </h1>
          <p className="mt-4 measure text-muted">
            It’s a problem on our side. Please try again in a moment.
          </p>
          {digest && <p className="mt-2 text-sm text-muted">Error reference: {digest}</p>}
          <button
            type="button"
            onClick={() => retry()}
            className="mt-8 min-h-11 rounded-lg border border-transparent bg-deep px-5 font-semibold text-white"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
