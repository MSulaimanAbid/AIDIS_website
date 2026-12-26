/**
 * @file Accessible form fields: text input, textarea and select.
 *
 * Form fields with visible labels, optional hint and error, wired with aria-describedby and
 * aria-invalid. Ids derive from `name` unless `id` is given. Usable from server or client code.
 *
 * Controls (concept video): 48px tall, a near-white fill and a 2px dark border inside the cream
 * form window, pixel-capital labels; the border turns purple on focus, plus the site's focus ring (its inner gap follows the surrounding `--focus-gap`), and a danger
 * border with an icon and message when invalid. Required is the default, so only optional
 * fields are marked, quietly.
 *
 * Why it exists: every form (the inquiry form, admin forms) needs the same
 * label, hint and error wiring so screen readers announce them correctly.
 */
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

/** Props every field takes, on top of the native control's own props. */
type FieldBaseProps = {
  name: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  id?: string;
  className?: string;
};

// Shared look for every control: normal, hover, focus, invalid (aria-invalid) and disabled states.
const controlClasses =
  "block min-h-12 w-full rounded-control border-2 border-control bg-raised px-4 py-3 text-body text-ink placeholder:text-faint " +
  "transition-colors duration-150 hover:border-faint focus:border-lavender focus:hover:border-lavender " +
  "aria-invalid:border-danger-fg aria-invalid:hover:border-danger-fg aria-invalid:focus:border-danger-fg " +
  "disabled:cursor-not-allowed disabled:border-line-strong disabled:bg-surface disabled:text-muted";

/**
 * Works out the ids a field needs.
 *
 * Input: `name`, the field name; optional `id` to use instead of the default.
 * Output: `{ fieldId, hintId, errorId }`, e.g. "field-email", "field-email-hint", "field-email-error".
 *
 * Why: the label, hint and error must point at the control by id, and deriving
 * them from the name keeps them unique and predictable.
 */
function fieldIds(name: string, id?: string) {
  const fieldId = id ?? `field-${name}`;
  return { fieldId, hintId: `${fieldId}-hint`, errorId: `${fieldId}-error` };
}

/**
 * Builds the control's aria-describedby value.
 *
 * Input: whether a hint and an error exist, and their ids.
 * Output: the ids that exist, space-separated, or `undefined` when there are none.
 *
 * Why: screen readers read the hint and error after the label; an empty
 * attribute is left out entirely.
 */
function describedBy(hasHint: boolean, hasError: boolean, hintId: string, errorId: string) {
  return [hasHint && hintId, hasError && errorId].filter(Boolean).join(" ") || undefined;
}

/**
 * The frame around a control: label, optional hint, the control, optional error.
 *
 * Input: the ids from `fieldIds`, `label`, `hint`, `error`, `optional`,
 * `className` and `children` (the control itself).
 * Output: a column with the label, hint, control and error message.
 *
 * Why: all three field types share this layout, so it is written once.
 */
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
      <label
        // Required is the default, so only optional fields get an "(optional)" marker.
        htmlFor={fieldId}
        className="pixel text-pixel text-ink"
      >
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

/**
 * A labelled single-line text input.
 *
 * Input: `name`, `label`, optional `hint`, `error`, `optional`, `id`, `className`
 * and any native `<input>` props (type, autoComplete...).
 * Output: the field shell wrapping an `<input>`.
 *
 * Why: inputs are required unless `optional`, and marked invalid with their
 * error described, without each form repeating that wiring.
 */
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
        // Only set when there is an error, so valid fields carry no aria-invalid at all.
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(!!hint, !!error, ids.hintId, ids.errorId)}
        className={controlClasses}
        {...input}
      />
    </FieldShell>
  );
}

/**
 * A labelled multi-line text area.
 *
 * Input: the same as `TextField`, plus `rows` (default 6) and any native `<textarea>` props.
 * Output: the field shell wrapping a vertically resizable `<textarea>`.
 *
 * Why: for longer answers such as a project description.
 */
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

/**
 * A labelled drop-down list.
 *
 * Input: the same as `TextField`, plus `options` ({ value, label }[]) and any
 * native `<select>` props except `children`.
 * Output: the field shell wrapping a `<select>` with a custom arrow icon.
 *
 * Why: choices from a fixed list, styled like the other controls.
 */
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
          // The native arrow is hidden (appearance-none); this rotated arrow replaces it and lets clicks pass through.
          name="arrow-right"
          className="pointer-events-none absolute top-1/2 right-4 size-4.5 -translate-y-1/2 rotate-90 text-muted"
        />
      </div>
    </FieldShell>
  );
}
