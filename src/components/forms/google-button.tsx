import { signInWithGoogleAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";

/** The Google "G" mark (official colours are part of the brand, not our palette). */
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4.5">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path fill="#FBBC05" d="M5.84 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.84Z" />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

/**
 * "Continue with Google" — a plain form posting to a Server Action, so it works
 * without client JavaScript. `next` is the page to land on after signing in.
 */
export function GoogleButton({ next, label = "Tiếp tục với Google" }: { next?: string; label?: string }) {
  return (
    <form action={signInWithGoogleAction}>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Button type="submit" variant="secondary" size="lg" block>
        <GoogleMark />
        {label}
      </Button>
    </form>
  );
}

/** "hoặc" divider between the OAuth button and the email form. */
export function AuthDivider() {
  return (
    <div className="flex items-center gap-3 text-xs font-extrabold tracking-widest text-muted-foreground uppercase" role="separator">
      <span className="h-0.5 flex-1 bg-border/20" />
      hoặc
      <span className="h-0.5 flex-1 bg-border/20" />
    </div>
  );
}
