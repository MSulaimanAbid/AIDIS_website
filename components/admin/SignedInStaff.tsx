/**
 * @file The signed-in staff badge and sign-out control in the admin header.
 *
 * What it does: shows who is signed in (name and role) and a way to sign out.
 * Development sessions get a plain form that calls our own sign-out action;
 * Clerk sessions get Clerk's profile menu and Clerk's sign-out button.
 *
 * Why it exists: staff must always see which identity they are using and be
 * able to leave, whichever sign-in method created the session.
 */
import { SignOutButton, UserButton } from "@clerk/nextjs";
import { signOutAction } from "@/app/admin/actions";
import { getAuthState } from "@/lib/server/auth";

// Shared look for both sign-out buttons so the two session types look the same.
const signOutClasses =
  "inline-flex min-h-11 items-center rounded-control border border-line-strong bg-raised px-4 font-medium text-ink transition-colors duration-150 hover:bg-overlay";

/**
 * Server component that renders the current staff member and sign-out control.
 *
 * Input: none (reads the auth state on the server).
 * Output: nothing when signed out; otherwise an optional "Name · Role" label and
 * a sign-out control suited to the session type.
 *
 * Why: the admin header needs to reflect the real session, and a dev session
 * cannot be signed out through Clerk (and vice versa).
 */
export async function SignedInStaff() {
  const state = await getAuthState();
  if (state.kind === "signed-out") return null;
  // Only a fully signed-in staff member has a name and role to show; denied sessions show none.
  const label =
    state.kind === "signed-in"
      ? `${state.staff.displayName} · ${state.staff.role === "owner" ? "Owner" : "Member"}`
      : null;

  // Development sessions use our own cookie; Clerk sessions get Clerk's profile menu (security
  // settings, two-step verification) and Clerk's sign-out.
  const viaDev = state.via === "dev";
  return (
    <div className="flex items-center gap-3 text-sm leading-5">
      {label && <span className="text-muted">{label}</span>}
      {viaDev ? (
        <form action={signOutAction}>
          <button type="submit" className={signOutClasses}>
            Sign out
          </button>
        </form>
      ) : (
        <>
          <UserButton
            // Clerk profile menu; the trigger is sized to a 44px touch target.
            appearance={{ elements: { userButtonTrigger: "min-h-11 min-w-11 justify-center" } }}
          />
          <SignOutButton
            // After signing out, land on the sign-in page with a "signed out" notice.
            redirectUrl="/admin/sign-in?signed-out=1"
          >
            <button type="button" className={signOutClasses}>
              Sign out
            </button>
          </SignOutButton>
        </>
      )}
    </div>
  );
}
