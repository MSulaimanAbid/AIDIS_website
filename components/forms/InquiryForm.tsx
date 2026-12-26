/**
 * @file The project inquiry ("brief") form (roadmap §9.2).
 *
 * What it does: collects name, email, company, service and message, validates them in the
 * browser, sends them and shows the result (success with a reference, field errors, rate
 * limit or "could not confirm").
 * With JavaScript: POSTs JSON to /api/inquiries (lib/inquiry-client.ts) with an Idempotency-Key
 * that is reused for an identical retry and replaced after any edit. Without JavaScript: the
 * same form posts to a server action that uses the same validator and storage path. Fields are
 * never cleared before the server confirms receipt.
 *
 * Why it exists: it is the site's main way for a visitor to start a project. It has two
 * layouts: the full contact page ("page") and the contact page's service cards ("card").
 */
"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, type CSSProperties, type ReactNode } from "react";
import { track } from "@/lib/analytics";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import {
  submitInquiryAction,
  type InquiryFormState,
  type InquiryFormValues,
} from "@/app/(site)/contact/actions";
import { Alert } from "@/components/ui/Alert";
import { Window } from "@/components/ui/Window";
import { Button } from "@/components/ui/Button";
import { EmailText } from "@/components/ui/EmailText";
import { SelectField, TextAreaField, TextField } from "@/components/ui/Field";
import { services } from "@/content/services";
import {
  inquiryLimits,
  sanitizeAttribution,
  validateInquiry,
  type Attribution,
  type InquiryField,
  inquiryServiceValues,
  type InquiryService,
} from "@/lib/inquiry-schema";
import { site } from "@/lib/site";
import { keyFor, sendInquiry, type LastAttempt } from "@/lib/inquiry-client";
import { cn } from "@/lib/cn";

/** Options for the service select: a prompt, every service from content, then "Not sure yet". */
const serviceOptions = [
  { value: "", label: "Choose a service" },
  ...services.map((s) => ({ value: s.slug, label: s.title })),
  { value: "unsure", label: "Not sure yet" },
];

/** Field order on screen, so the error summary lists problems in the same order. */
const fieldOrder: InquiryField[] = ["name", "email", "company", "service", "message"];
/** Visible label of each field, reused in the error summary links. */
const fieldLabels: Record<InquiryField, string> = {
  name: "Name",
  email: "Email",
  company: "Company",
  service: "Service",
  message: "What would you like to improve?",
};

/** The server action's statuses plus "sending", which only exists in the browser. */
type Status = InquiryFormState["status"] | "sending";

/**
 * Turns a wait in seconds into friendly text.
 *
 * Input: `seconds` to wait.
 * Output: "about a minute" or "about N minutes" (rounded up).
 *
 * Why: the rate-limit message reads better in minutes than in raw seconds.
 */
function minutes(seconds: number) {
  const m = Math.ceil(seconds / 60);
  return m <= 1 ? "about a minute" : `about ${m} minutes`;
}

/**
 * Reads `?service=` from the URL and preselects it (still editable).
 *
 * Input: `onService`, called with the service when the URL names a valid one.
 * Output: nothing visible (renders null).
 *
 * Why: rendered on its own inside <Suspense>, so the form itself stays in the static page: only
 * this invisible reader waits for the URL. That keeps the form from being swapped out after
 * load, which used to delay the page's largest paint.
 */
function ServiceFromUrl({ onService }: { onService: (service: InquiryService) => void }) {
  const requested = useSearchParams().get("service") ?? "";
  useEffect(() => {
    // Ignore unknown values so a hand-edited URL cannot set an invalid service.
    if ((inquiryServiceValues as readonly string[]).includes(requested)) {
      onService(requested as InquiryService);
    }
  }, [requested, onService]);
  return null;
}

/**
 * "Brief ready" meter (contact cards), a ten-step pixel bar. It shows the larger of the required
 * fields done and how far the brief has been scrolled (client request); while the pointer is on
 * the send button (or it has focus) it climbs to 100% and drops back when the pointer leaves. The
 * change runs in CSS (app/styles/contact-brief.css .brief-meter); the screen-reader value is the fields done.
 *
 * Input: `value` (0–100, required fields done, for screen readers), `shown` (0–100, what the
 * bar displays) and `charged` (true while the send button is hovered or focused).
 * Output: a label with the percentage and a progressbar track.
 *
 * Why: gives the visitor a playful sense of how close the brief is to ready.
 */
function BriefMeter({ value, shown, charged }: { value: number; shown: number; charged: boolean }) {
  return (
    <div className="brief-meter" data-charged={charged || undefined}>
      <span className="pixel text-pixel text-ink" aria-hidden="true">
        Brief ready ·{" "}
        <span
          className="brief-meter-pct"
          data-shown={charged ? 100 : shown}
          style={{ "--to": charged ? 100 : shown } as CSSProperties}
        />
      </span>
      <span
        role="progressbar"
        aria-label="Brief ready"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        className="brief-meter-track"
      >
        <span
          className="brief-meter-fill"
          style={{ "--to": charged ? 100 : shown } as CSSProperties}
        />
      </span>
    </div>
  );
}

/**
 * Renders the inquiry form and handles sending it.
 *
 * Input (props): `layout` ("page" or "card"), `messagePlaceholder`, `cardTag`,
 * `defaultService`, `selectService`, `serviceFromUrl` and `submitNote`, each described below.
 * Output: the form, or after a confirmed send, a "Message" window with the reference number.
 *
 * Why: one component serves both the contact page and the service cards, so validation,
 * sending and error handling are written once.
 */
export function InquiryForm({
  defaultService = "",
  selectService,
  serviceFromUrl = false,
  layout = "page",
  messagePlaceholder,
  cardTag,
  submitNote,
}: {
  /**
   * `card`: the contact cards' brief (26 Dec 2026). The card is the service, so once scripts run
   * there is no service field (without JavaScript it stays, so the brief can still be sent);
   * placeholders, a "brief ready" meter beside the send button and a status bar.
   */
  layout?: "page" | "card";
  /** Example text in the message box, e.g. a typical problem for the card's service. */
  messagePlaceholder?: string;
  /** Right end of the card's status bar, e.g. "Card 03". */
  cardTag?: string;
  defaultService?: InquiryService | "";
  /**
   * Selects this service whenever it changes (the contact page's service cards); the rest of the
   * draft is kept. The field stays editable.
   */
  selectService?: InquiryService;
  /** Preselect the service from the page URL's `?service=` (editable). */
  serviceFromUrl?: boolean;
  /** Short note shown beside the send button (e.g. the privacy note the form refers to). */
  submitNote?: ReactNode;
}) {
  // Server action state: used by the no-JavaScript path and as the initial values.
  const [actionState, formAction] = useActionState<InquiryFormState, FormData>(
    submitInquiryAction,
    {
      status: "idle",
      values: { name: "", email: "", company: "", service: defaultService, message: "" },
    },
  );

  // The draft the visitor is typing; a card's service wins over the default.
  const [values, setValues] = useState<InquiryFormValues>(() =>
    selectService ? { ...actionState.values, service: selectService } : actionState.values,
  );
  // A newly chosen service card: select its service (adjusting state during render, not in an
  // effect, so the form never shows the old choice).
  const [chosen, setChosen] = useState(selectService);
  if (selectService !== chosen) {
    setChosen(selectService);
    if (selectService) setValues((v) => ({ ...v, service: selectService }));
  }
  // Per-field error messages, the current status, the stored brief's reference, the
  // rate-limit wait and the campaign tags sent with the brief.
  const [errors, setErrors] = useState(actionState.fieldErrors ?? {});
  const [status, setStatus] = useState<Status>(actionState.status);
  // Used to open the Thank-you page once a send is confirmed.
  const router = useRouter();
  const [reference, setReference] = useState(actionState.reference);
  const [retryAfter, setRetryAfter] = useState(actionState.retryAfterSeconds);
  const [attribution, setAttribution] = useState<Attribution | undefined>();
  /** True once the form's scripts run; exposed as `data-ready` so tests know clicks are handled. */
  const [ready, setReady] = useState(false);
  /** Card layout: the pointer or focus is on the send button (the meter climbs to 100%). */
  const [charged, setCharged] = useState(false);
  /** Card layout: how far the popup body has been scrolled, 0–100. */
  const [scrolled, setScrolled] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  // Card layout: follow the scroll of the popup body the form sits in.
  useEffect(() => {
    if (layout !== "card") return;
    const box = formRef.current?.closest<HTMLElement>(".retro-popup-body");
    if (!box) return;
    // Pending animation frame id; 0 means none is queued.
    let frame = 0;
    /** Measures the scroll position as 0–100 (0 when the box cannot scroll). */
    const measure = () => {
      frame = 0;
      const range = box.scrollHeight - box.clientHeight;
      setScrolled(range > 1 ? Math.round((box.scrollTop / range) * 100) : 0);
    };
    /** Scroll handler: measures at most once per frame so scrolling stays smooth. */
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    box.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      box.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [layout]);
  // The last body sent and its Idempotency-Key, so an identical retry reuses the key.
  const lastAttempt = useRef<LastAttempt>(null);
  // Focus targets: the error summary, and the area that shows the send result.
  const summaryRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  // Campaign tags from the landing URL (validated; invalid tags are discarded).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tags = sanitizeAttribution({
      source: params.get("utm_source") ?? undefined,
      medium: params.get("utm_medium") ?? undefined,
      campaign: params.get("utm_campaign") ?? undefined,
      content: params.get("utm_content") ?? undefined,
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the URL once after mount
    setAttribution(tags);
    setReady(true);
  }, []);

  // Stable callback for ServiceFromUrl, so its effect does not rerun on every render.
  const preselectService = useCallback(
    (service: InquiryService) => setValues((v) => ({ ...v, service })),
    [],
  );

  /**
   * Makes a change handler for one field.
   * Input: the `field` name. Output: a handler that takes the change event.
   * Why: stores the new value and clears that field's error as soon as the visitor edits it.
   */
  const update = (field: InquiryField) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  /**
   * Focuses an element on the next frame.
   * Input: a `ref` to the element. Output: the animation frame id.
   * Why: the element (e.g. the error summary) may only appear after this render.
   */
  const focusLater = (ref: React.RefObject<HTMLElement | null>) =>
    requestAnimationFrame(() => ref.current?.focus());

  /**
   * Handles submit when JavaScript runs.
   * Input: the form submit event. Output: a Promise that resolves when the send is handled.
   * Why: validates in the browser first, sends with an Idempotency-Key, then shows the outcome
   * and moves focus to it so screen reader users hear the result.
   */
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // JavaScript path; the server action handles no-JS submissions.
    if (status === "sending") return; // double-click guard

    const validation = validateInquiry(values);
    if (!validation.ok) {
      setErrors(validation.fieldErrors);
      setStatus("invalid");
      focusLater(summaryRef);
      return;
    }
    setErrors({});

    const body = JSON.stringify({ ...values, attribution });
    const key = keyFor(body, lastAttempt.current); // new key after edits
    lastAttempt.current = { body, key };

    setStatus("sending");
    const outcome = await sendInquiry(body, key);
    switch (outcome.kind) {
      case "success":
        // Count only newly stored briefs, not a repeat of one already stored.
        if (outcome.created)
          track({ name: "inquiry_created", service: values.service || "unsure" });
        setReference(outcome.reference);
        setStatus("success");
        // The save is confirmed: go to the Thank-you page. The confirmation below shows for
        // the moment the navigation takes (and stays if it cannot happen).
        router.push(`/thank-you?ref=${encodeURIComponent(outcome.reference)}`);
        break;
      case "invalid":
        setErrors(outcome.fieldErrors);
        setStatus("invalid");
        focusLater(summaryRef);
        // Return early: focus goes to the error summary, not the feedback area.
        return;
      case "rate-limited":
        setRetryAfter(outcome.retryAfterSeconds);
        setStatus("rate-limited");
        break;
      case "unavailable":
        // Forget the key when the server says it may not be reused, so the retry gets a new one.
        if (outcome.freshKey) lastAttempt.current = null;
        setStatus("unavailable");
        break;
    }
    focusLater(feedbackRef);
  };

  // Fields with an error, in on-screen order, for the summary.
  const errorList = fieldOrder.filter((f) => errors[f]);

  // After a confirmed send, replace the form with the confirmation.
  if (status === "success") {
    return (
      <div ref={feedbackRef} tabIndex={-1} className="focus:outline-none">
        {/* The reply arrives as a small "Message" window popping up (concept video). */}
        <Window label="Message" className="popup-in shadow-px-lg" bodyClassName="p-5 sm:p-6">
          {/* Drawn only here, after the server has returned a reference (globals.css .success-mark). */}
          <svg viewBox="0 0 48 48" aria-hidden="true" className="success-mark mb-5 size-12">
            <rect x="3" y="3" width="42" height="42" pathLength={1} />
            <path d="M14 24.5l7 7 13-14" pathLength={1} />
          </svg>
          <Alert
            tone="success"
            role="status"
            title="Thank you — we received your project brief"
            className="animate-rise [animation-delay:250ms]"
          >
            <p>
              Your reference is <strong className="font-mono font-normal">{reference}</strong>. We
              will reply to <strong className="font-medium">{values.email.trim()}</strong>.
            </p>
            <p className="mt-2">Please keep the reference if you contact us about this brief.</p>
          </Alert>
        </Window>
        <Button
          variant="secondary"
          className="mt-6"
          // Start a fresh, empty brief (keeping the card's or page's preselected service) with a
          // new key.
          onClick={() => {
            setValues({
              name: "",
              email: "",
              company: "",
              service: selectService ?? defaultService,
              message: "",
            });
            setReference(undefined);
            lastAttempt.current = null;
            setStatus("idle");
          }}
        >
          Send another brief
        </Button>
      </div>
    );
  }

  const sending = status === "sending";
  const card = layout === "card";
  // Card layout with scripts running: the service comes from the card, not a field.
  const fixedService = card && ready;

  // Required fields done (the message counts by length until it reaches its minimum).
  // The service is treated as filled so an empty service never lowers the meter.
  const check = validateInquiry({ ...values, service: values.service || "unsure" });
  const bad = check.ok ? {} : check.fieldErrors;
  // Partial credit for a short message, capped at 95% until it is valid.
  const messageShare = bad.message
    ? Math.min(values.message.trim().length / inquiryLimits.message.min, 0.95)
    : 1;
  // Name, email and message each count for a third of 100%.
  const readiness = Math.round(
    ((bad.name ? 0 : 1) + (bad.email ? 0 : 1) + messageShare) * (100 / 3),
  );
  // How many required fields still need work, for the card's status bar.
  const waiting = (bad.name ? 1 : 0) + (bad.email ? 1 : 0) + (bad.message ? 1 : 0);

  return (
    <form
      ref={formRef}
      // `action` is the no-JavaScript path; `onSubmit` takes over once scripts run.
      action={formAction}
      onSubmit={onSubmit}
      // Our own validation shows the messages, so turn off the browser's popups.
      noValidate
      data-analytics="contact-form"
      data-ready={ready ? "" : undefined}
      aria-describedby="form-privacy-note"
      aria-busy={sending}
      className="relative flex flex-col gap-6"
    >
      {status === "invalid" && errorList.length > 0 && (
        <Alert
          ref={summaryRef}
          tone="error"
          role="alert"
          tabIndex={-1}
          id="error-summary"
          title={`Please fix ${errorList.length === 1 ? "1 problem" : `${errorList.length} problems`}`}
          className="focus:outline-3 focus:outline-offset-2 focus:outline-(--focus-ring)"
        >
          <ul className="mt-1 list-disc pl-5">
            {errorList.map((f) => (
              <li key={f}>
                <a href={`#field-${f}`} className="underline underline-offset-4">
                  {fieldLabels[f]}: {errors[f]}
                </a>
              </li>
            ))}
          </ul>
        </Alert>
      )}

      {serviceFromUrl && (
        <Suspense fallback={null}>
          <ServiceFromUrl onService={preselectService} />
        </Suspense>
      )}

      {/* Spam trap: hidden from people and assistive tech; bots tend to fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Leave this field empty
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <TextField
          name="name"
          label={fieldLabels.name}
          placeholder={card ? "Your name" : undefined}
          autoComplete="name"
          maxLength={inquiryLimits.name.max}
          value={values.name}
          onChange={update("name")}
          error={errors.name}
        />
        <TextField
          name="email"
          label={fieldLabels.email}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder={card ? "you@company.com" : undefined}
          maxLength={inquiryLimits.email.max}
          value={values.email}
          onChange={update("email")}
          error={errors.email}
        />
      </div>
      <div className={cn("grid gap-6", !fixedService && "md:grid-cols-2")}>
        <TextField
          name="company"
          label={fieldLabels.company}
          placeholder={card ? "Company name" : undefined}
          optional
          autoComplete="organization"
          maxLength={inquiryLimits.company.max}
          value={values.company}
          onChange={update("company")}
          error={errors.company}
        />
        {fixedService ? (
          <input type="hidden" name="service" value={values.service} />
        ) : (
          <SelectField
            name="service"
            label={fieldLabels.service}
            options={serviceOptions}
            value={values.service}
            onChange={update("service")}
            error={errors.service}
          />
        )}
      </div>
      <TextAreaField
        name="message"
        label={fieldLabels.message}
        rows={card ? 5 : 4}
        placeholder={messagePlaceholder}
        hint={`Describe one task and an example of the result you need (${inquiryLimits.message.min}–${inquiryLimits.message.max.toLocaleString("en-US")} characters). Please don't include passwords, customer details or private files.`}
        maxLength={inquiryLimits.message.max}
        value={values.message}
        onChange={update("message")}
        error={errors.message}
      />
      <p
        // Visual character counter; hidden from screen readers, the hint already gives limits.
        className="-mt-4 text-right font-mono text-meta text-faint"
        aria-hidden="true"
      >
        {values.message.length.toLocaleString("en-US")} /{" "}
        {inquiryLimits.message.max.toLocaleString("en-US")}
      </p>

      <div ref={feedbackRef} tabIndex={-1} className="flex flex-col gap-4 focus:outline-none">
        {status === "rate-limited" && (
          <Alert tone="warning" role="status" title="Too many briefs sent from this network">
            Please wait {minutes(retryAfter ?? 600)} and send again, or email us at{" "}
            <a href={`mailto:${site.email}`} className="font-medium underline underline-offset-4">
              <EmailText email={site.email} />
            </a>
            . Your draft is still here.
          </Alert>
        )}
        {status === "unavailable" && (
          <Alert tone="warning" role="status" title="We couldn’t confirm your brief was received">
            Your draft is still here. Please try sending again in a moment, or email it to{" "}
            <a href={`mailto:${site.email}`} className="font-medium underline underline-offset-4">
              <EmailText email={site.email} />
            </a>
            .
          </Alert>
        )}
        <div
          className={cn(
            "flex flex-col gap-4",
            card ? "sm:flex-row sm:items-end sm:gap-5" : "sm:flex-row sm:items-center sm:gap-6",
          )}
        >
          {card && (
            <BriefMeter value={readiness} shown={Math.max(readiness, scrolled)} charged={charged} />
          )}
          <Button
            type="submit"
            size="lg"
            arrow={!sending}
            // aria-disabled (not disabled) keeps the button focusable while sending.
            aria-disabled={sending}
            className="shrink-0 whitespace-nowrap"
            onPointerEnter={card ? () => setCharged(true) : undefined}
            onPointerLeave={card ? () => setCharged(false) : undefined}
            onFocus={card ? () => setCharged(true) : undefined}
            onBlur={card ? () => setCharged(false) : undefined}
          >
            {sending && <span aria-hidden="true" className="form-spinner" />}
            {sending
              ? "Sending…"
              : status === "unavailable"
                ? "Try sending again"
                : "Send project brief"}
          </Button>
          {!card && submitNote}
        </div>
        {card && submitNote}
        <p role="status" aria-live="polite" className="sr-only">
          {sending ? "Sending your project brief." : ""}
        </p>
      </div>
      {card && (
        <div className="brief-status pixel" aria-hidden="true">
          <span>
            Status:{" "}
            {sending
              ? "sending…"
              : waiting
                ? `waiting for ${waiting} field${waiting === 1 ? "" : "s"}`
                : "ready to send"}
          </span>
          {cardTag && <span>{cardTag}</span>}
        </div>
      )}
    </form>
  );
}
