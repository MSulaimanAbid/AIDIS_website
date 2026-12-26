/**
 * @file The contact page's service cards and the popup brief form they open.
 *
 * What it does: shows one card per service plus "Not sure yet"; clicking a card opens a modal
 * <dialog> holding the InquiryForm for that service.
 *
 * Why it exists: visitors pick what they need first, then fill a short form tailored to that
 * service (heading, question and example text) instead of one generic form.
 */
"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { serviceIcons } from "@/components/blocks/service-icons";
import { Icon, type IconName } from "@/components/ui/Icon";
import { PixelArrow, PixelCross } from "@/components/ui/PixelIcons";
import { services } from "@/content/services";
import { inquiryServiceValues, type InquiryService } from "@/lib/inquiry-schema";
import { cn } from "@/lib/cn";
import { InquiryForm } from "./InquiryForm";

/** One contact card: copy from content/services.ts (and the contact page for "Not sure yet"). */
type Brief = {
  service: InquiryService;
  /** Card and popup heading. */
  title: string;
  /** The popup's own heading, e.g. "Discuss an AI project". */
  heading: string;
  question: string;
  /** Example in the message box: a typical problem for the service. */
  example: string;
  icon: IconName;
  /** Decorative title-bar label. */
  app: string;
};

/** All cards: one built from each service in content, then a fixed "Not sure yet" card. */
const briefs: readonly Brief[] = [
  ...services.map((s) => ({
    service: s.slug,
    title: s.title,
    heading: s.ctaLabel,
    question: s.openingQuestion,
    example: `e.g. ${s.problems[0].text}`,
    icon: serviceIcons[s.slug],
    app: `BRIEF_${s.slug.toUpperCase()}.EXE`,
  })),
  {
    service: "unsure",
    title: "Not sure yet",
    heading: "Discuss a project",
    question: "Tell us about one task you’d like to improve.",
    example: "e.g. Every Monday we copy orders from three sheets into one report…",
    icon: "mail",
    app: "NEW_PROJECT.EXE",
  },
];

/** Id of the dialog; the cards link to it so they still work without JavaScript. */
const FORM_ID = "brief-form";

/**
 * Contact cards (26 Dec 2026): one RetroUI-style pixel card per service, plus "Not sure yet". A
 * card opens a retro popup window (the "Project brief" card the client supplied as reference) with
 * that service's heading and opening question and the brief form for that service: the card is
 * the service, so the form has no service field. The draft is kept while the visitor closes the
 * popup or switches card. `/contact?service=web` opens the
 * Web card directly.
 *
 * Without JavaScript the cards are links to the form, which the page shows inline instead of as a
 * popup (see the <noscript> style in app/(site)/contact/page.tsx).
 *
 * Input: `submitNote`, shown beside the form's send button (e.g. the privacy note).
 * Output: the list of cards and the (initially closed) popup dialog.
 */
export function ServiceBriefs({ submitNote }: { submitNote?: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // The card that opened the popup, so focus can return to it on close.
  const opener = useRef<HTMLElement | null>(null);
  // The card whose brief is shown; null until one is opened.
  const [current, setCurrent] = useState<Brief | null>(null);

  /**
   * Opens the popup for a card.
   * Input: `brief`, the card to show; `from`, the element that opened it (optional).
   * Output: none.
   * Why: one place that records the opener, switches the brief and shows the modal.
   */
  const open = useCallback((brief: Brief, from?: HTMLElement | null) => {
    opener.current = from ?? null;
    setCurrent(brief);
    const d = dialog.current;
    // showModal throws if the dialog is already open, so only call it when closed.
    if (d && !d.open) d.showModal();
  }, []);

  // `?service=` from service pages and the services catalogue opens that card's popup.
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("service") ?? "";
    if (!(inquiryServiceValues as readonly string[]).includes(requested)) return;
    const brief = briefs.find((b) => b.service === requested);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the URL once after mount
    if (brief) open(brief);
  }, [open]);

  /**
   * Makes a card's click handler.
   * Input: the card's `brief`. Output: a handler for the link's click event.
   * Why: opens the popup instead of following the link.
   */
  const onCard = (brief: Brief) => (e: MouseEvent<HTMLAnchorElement>) => {
    // Leave modified clicks (new tab, new window…) to the browser.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open(brief, e.currentTarget);
  };

  /** Closes the popup; the dialog's onClose then returns focus to the card. */
  const close = () => dialog.current?.close();

  return (
    <>
      {/* Phones: compact rows (icon, title and question, ▸). From 640px: full cards. */}
      <ul className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
        {briefs.map((b, i) => (
          <li key={b.service} className="flex">
            <a
              href={`#${FORM_ID}`}
              onClick={onCard(b)}
              aria-haspopup="dialog"
              data-service={b.service}
              className={cn(
                "retro-card retro-card-action grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 on-cream px-3 py-2.5",
                "sm:flex sm:flex-col sm:items-stretch sm:gap-4 sm:p-5",
                b.service === "unsure" && "retro-card-quiet",
              )}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="inline-flex size-9 items-center justify-center border-2 border-outline bg-lavender-fill text-lavender-ink sm:size-10">
                  <Icon name={b.icon} className="size-4.5 sm:size-5" />
                </span>
                <span aria-hidden="true" className="hidden pixel text-pixel text-muted sm:inline">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </span>
              <span className="flex min-w-0 flex-col gap-0.5 sm:gap-2">
                <span className="leading-snug font-medium text-ink sm:text-h3 sm:font-normal">
                  {b.title}
                </span>
                <span className="line-clamp-2 text-small text-muted sm:line-clamp-none">
                  {b.question}
                </span>
              </span>
              <span className="retro-card-cta pixel text-pixel max-sm:min-h-9 max-sm:self-center max-sm:px-2.5 sm:mt-auto">
                <span className="max-sm:sr-only">Start this brief</span>
                <PixelArrow />
              </span>
            </a>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        id={FORM_ID}
        aria-labelledby="brief-title"
        className="retro-popup"
        // Return focus to the card that opened the popup.
        onClose={() => opener.current?.focus()}
        onClick={(e) => {
          // A click on the backdrop (the dialog box itself, outside the window) closes it.
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="retro-card flex max-h-full flex-col on-cream">
          <div className="retro-popup-bar">
            <span aria-hidden="true" className="window-box" />
            <span aria-hidden="true" className="window-tab">
              {current?.app ?? "NEW_PROJECT.EXE"}
            </span>
            <button
              type="button"
              onClick={close}
              aria-label="Close the brief"
              className="retro-popup-close"
            >
              <PixelCross className="size-2.5" />
            </button>
          </div>
          <div className="retro-popup-body">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="brief-title" className="brief-heading pixel text-ink">
                {current?.heading ?? "Project brief"}
              </h2>
              <p className="text-small text-muted">
                All fields are required unless marked optional.
              </p>
            </div>
            {current && <p className="mt-2 text-small text-muted">{current.question}</p>}
            <div className="mt-5">
              <InquiryForm
                layout="card"
                selectService={current?.service}
                messagePlaceholder={current?.example}
                // e.g. "Card 03": the card's position in the list.
                cardTag={
                  current
                    ? `Card ${String(briefs.indexOf(current) + 1).padStart(2, "0")}`
                    : undefined
                }
                submitNote={submitNote}
              />
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
