import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

/*
 * Form fields with visible labels, optional hint and error, wired with aria-describedby and
 * aria-invalid. Ids derive from `name` unless `id` is given. Usable from server or client code.
 *
 * Controls (concept video): 48px tall, a near-white fill and a 2px dark border inside the cream
 * form window, pixel-capital labels; the border turns purple on focus, plus the site's focus ring (its inner gap follows the surrounding `--focus-gap`), and a danger
 * border with an icon and message when invalid. Required is the default, so only optional
 * fields are marked, quietly.
 */

type FieldBaseProps = {
  name: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  id?: string;
  className?: string;
};

const controlClasses =
  "block min-h-12 w-full rounded-control border-2 border-control bg-raised px-4 py-3 text-body text-ink placeholder:text-faint " +
  "transition-colors duration-150 hover:border-faint focus:border-lavender focus:hover:border-lavender " +
  "aria-invalid:border-danger-fg aria-invalid:hover:border-danger-fg aria-invalid:focus:border-danger-fg " +
  "disabled:cursor-not-allowed disabled:border-line-strong disabled:bg-surface disabled:text-muted";

function fieldIds(name: string, id?: string) {
  const fieldId = id ?? `field-${name}`;
  return { fieldId, hintId: `${fieldId}-hint`, errorId: `${fieldId}-error` };
}

function describedBy(hasHint: boolean, hasError: boolean, hintId: string, errorId: string) {
  return [hasHint && hintId, hasError && errorId].filter(Boolean).join(" ") || undefined;
}

function FieldShell({
  fieldId,
  hintId,
  errorId,
  label,
  hint,
  error,
  optional,
  className,
  children,
}: Omit<FieldBaseProps, "name" | "id"> & {
  fieldId: string;
  hintId: string;
  errorId: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={fieldId} className="pixel text-pixel text-ink">
        {label}
        {optional && (
          <>
            {" "}
            <span className="text-muted">(optional)</span>
          </>
        )}
      </label>
      {hint && (
        <p id={hintId} className="text-small text-muted">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={errorId} className="flex items-start gap-2 text-small font-medium text-danger-fg">
          <Icon name="error" className="mt-px size-4.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({
  name,
  label,
  hint,
  error,
  optional,
  id,
  className,
  ...input
}: FieldBaseProps & Omit<ComponentProps<"input">, "name" | "id" | "className">) {
  const ids = fieldIds(name, id);
  return (
    <FieldShell
      {...ids}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={className}
    >
      <input
        id={ids.fieldId}
        name={name}
        required={!optional}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(!!hint, !!error, ids.hintId, ids.errorId)}
        className={controlClasses}
        {...input}
      />
    </FieldShell>
  );
}

export function TextAreaField({
  name,
  label,
  hint,
  error,
  optional,
  id,
  className,
  rows = 6,
  ...textarea
}: FieldBaseProps & Omit<ComponentProps<"textarea">, "name" | "id" | "className">) {
  const ids = fieldIds(name, id);
  return (
    <FieldShell
      {...ids}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={className}
    >
      <textarea
        id={ids.fieldId}
        name={name}
        rows={rows}
        required={!optional}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(!!hint, !!error, ids.hintId, ids.errorId)}
        className={cn(controlClasses, "resize-y")}
        {...textarea}
      />
    </FieldShell>
  );
}

export function SelectField({
  name,
  label,
  hint,
  error,
  optional,
  id,
  className,
  options,
  ...select
}: FieldBaseProps & {
  options: ReadonlyArray<{ value: string; label: string }>;
} & Omit<ComponentProps<"select">, "name" | "id" | "className" | "children">) {
  const ids = fieldIds(name, id);
  return (
    <FieldShell
      {...ids}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      className={className}
    >
      <div className="relative">
        <select
          id={ids.fieldId}
          name={name}
          required={!optional}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(!!hint, !!error, ids.hintId, ids.errorId)}
          className={cn(controlClasses, "appearance-none pr-12")}
          {...select}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <Icon
          name="arrow-right"
          className="pointer-events-none absolute top-1/2 right-4 size-4.5 -translate-y-1/2 rotate-90 text-muted"
        />
      </div>
    </FieldShell>
  );
}
