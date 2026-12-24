import { SignOutButton, UserButton } from "@clerk/nextjs";
import { signOutAction } from "@/app/admin/actions";
import { getAuthState } from "@/lib/server/auth";

const signOutClasses =
  "inline-flex min-h-11 items-center rounded-control border border-line-strong bg-raised px-4 font-medium text-ink transition-colors duration-150 hover:bg-overlay";

export async function SignedInStaff() {
  const state = await getAuthState();
  if (state.kind === "signed-out") return null;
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
            appearance={{ elements: { userButtonTrigger: "min-h-11 min-w-11 justify-center" } }}
          />
          <SignOutButton redirectUrl="/admin/sign-in?signed-out=1">
            <button type="button" className={signOutClasses}>
              Sign out
            </button>
          </SignOutButton>
        </>
      )}
    </div>
  );
}
