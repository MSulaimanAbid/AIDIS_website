"use client";

import { useSearchParams } from "next/navigation";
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
import { cn } from "@/lib/cn";

const serviceOptions = [
  { value: "", label: "Choose a service" },
  ...services.map((s) => ({ value: s.slug, label: s.title })),
  { value: "unsure", label: "Not sure yet" },
];

const fieldOrder: InquiryField[] = ["name", "email", "company", "service", "message"];
const fieldLabels: Record<InquiryField, string> = {
  name: "Name",
  email: "Email",
  company: "Company",
  service: "Service",
  message: "What would you like to improve?",
};

const REQUEST_TIMEOUT_MS = 15_000;

type Status = InquiryFormState["status"] | "sending";

function minutes(seconds: number) {
  const m = Math.ceil(seconds / 60);
  return m <= 1 ? "about a minute" : `about ${m} minutes`;
}

function newKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Inquiry form (roadmap §9.2).
 * With JavaScript: POSTs JSON to /api/inquiries with an Idempotency-Key that is reused for an
 * identical retry and replaced after any edit. Without JavaScript: the same form posts to a server
 * action that uses the same validator and storage path. Fields are never cleared before the server
 * confirms receipt.
 */
/**
 * Reads `?service=` and preselects it (still editable). Rendered on its own inside <Suspense>, so the
 * form itself stays in the static page: only this invisible reader waits for the URL. That keeps
 * the form from being swapped out after load, which used to delay the page's largest paint.
 */
function ServiceFromUrl({ onService }: { onService: (service: InquiryService) => void }) {
  const requested = useSearchParams().get("service") ?? "";
  useEffect(() => {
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
 * change runs in CSS (globals.css .brief-meter); the screen-reader value is the fields done.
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
  const [actionState, formAction] = useActionState<InquiryFormState, FormData>(
    submitInquiryAction,
    {
      status: "idle",
      values: { name: "", email: "", company: "", service: defaultService, message: "" },
    },
  );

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
  const [errors, setErrors] = useState(actionState.fieldErrors ?? {});
  const [status, setStatus] = useState<Status>(actionState.status);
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
    let frame = 0;
    const measure = () => {
      frame = 0;
      const range = box.scrollHeight - box.clientHeight;
      setScrolled(range > 1 ? Math.round((box.scrollTop / range) * 100) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    box.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      box.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [layout]);
  const lastAttempt = useRef<{ body: string; key: string } | null>(null);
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

  const preselectService = useCallback(
    (service: InquiryService) => setValues((v) => ({ ...v, service })),
    [],
  );

  const update = (field: InquiryField) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const focusLater = (ref: React.RefObject<HTMLElement | null>) =>
    requestAnimationFrame(() => ref.current?.focus());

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
    const key = lastAttempt.current?.body === body ? lastAttempt.current.key : newKey(); // new key after edits
    lastAttempt.current = { body, key };

    setStatus("sending");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": key },
        body,
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => ({}))) as {
        reference?: string;
        fieldErrors?: Partial<Record<InquiryField, string>>;
        retryAfterSeconds?: number;
      };
      if ((res.status === 201 || res.status === 200) && data.reference) {
        if (res.status === 201)
          track({ name: "inquiry_created", service: values.service || "unsure" });
        setReference(data.reference);
        setStatus("success");
      } else if (res.status === 422) {
        setErrors(data.fieldErrors ?? {});
        setStatus("invalid");
        focusLater(summaryRef);
        return;
      } else if (res.status === 429) {
        setRetryAfter(data.retryAfterSeconds ?? Number(res.headers.get("Retry-After") ?? 600));
        setStatus("rate-limited");
      } else {
        // 409 (key reused with different content) → next attempt gets a fresh key.
        if (res.status === 409) lastAttempt.current = null;
        setStatus("unavailable");
      }
    } catch {
      // Timeout or network failure: delivery is uncertain, so keep the key for an identical retry.
      setStatus("unavailable");
    } finally {
      clearTimeout(timer);
    }
    focusLater(feedbackRef);
  };

  const errorList = fieldOrder.filter((f) => errors[f]);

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
          onClick={() => {
            setValues({
              name: "",
              email: "",
              company: "",
              service: selectService ?? "",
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
  const check = validateInquiry({ ...values, service: values.service || "unsure" });
  const bad = check.ok ? {} : check.fieldErrors;
  const messageShare = bad.message
    ? Math.min(values.message.trim().length / inquiryLimits.message.min, 0.95)
    : 1;
  const readiness = Math.round(
    ((bad.name ? 0 : 1) + (bad.email ? 0 : 1) + messageShare) * (100 / 3),
  );
  const waiting = (bad.name ? 1 : 0) + (bad.email ? 1 : 0) + (bad.message ? 1 : 0);

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={onSubmit}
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
      <p className="-mt-4 text-right font-mono text-meta text-faint" aria-hidden="true">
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
