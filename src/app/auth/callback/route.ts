import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Magic links land here. Supports both PKCE (?code=) and token-hash
// (?token_hash=&type=) links, then sends first-time users to set
// their public display name. Failures return to /login with the
// real error shown, instead of failing silently.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const supabase = await createClient();

  let error: { message: string } | null = null;
  if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code));
  } else if (tokenHash && type) {
    ({ error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as "magiclink" | "email" | "signup" | "recovery" | "invite" | "email_change",
    }));
  } else {
    error = { message: "Sign-in link was incomplete. Request a new link and open it in the same browser." };
  }
  if (error) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.message)}`,
    );
  }

  const { data } = await supabase.rpc("my_profile");
  const profile = Array.isArray(data) ? data[0] : data;
  const dest = profile && !profile.name_set ? "/profile" : "/";
  return NextResponse.redirect(`${origin}${dest}`);
}
