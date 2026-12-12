"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isDemo } from "@/lib/demo";
import { createClient } from "@/lib/supabase/client";

export default function Nav() {
  const [signedIn, setSignedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    if (isDemo) return;
    const supabase = createClient();
    async function check(session: unknown) {
      setSignedIn(!!session);
      if (!session) { setIsAdmin(false); return; }
      const { data } = await supabase.rpc("my_profile");
      const profile = Array.isArray(data) ? data[0] : data;
      setIsAdmin(!!profile?.is_admin);
    }
    supabase.auth.getSession().then(({ data }) => check(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => check(session));
    return () => sub.subscription.unsubscribe();
  }, []);
  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto max-w-3xl px-5 py-4">
        <Link href="/" className="text-xl font-semibold tracking-tight text-neutral-900">Tiwi</Link>
        <nav className="mt-3 flex items-center gap-4 overflow-x-auto whitespace-nowrap pb-1 text-sm text-neutral-600 sm:gap-5">
          <Link className="hover:text-neutral-900" href="/">People</Link>
          <Link className="hover:text-neutral-900" href="/leaderboard">Leaderboard</Link>
          <Link className="hover:text-neutral-900" href="/inbox">Inbox</Link>
          {isAdmin && (
            <Link className="hover:text-neutral-900" href="/admin">Admin</Link>
          )}
          {signedIn ? (
            <>
              <Link className="hover:text-neutral-900" href="/my-letters">My letters</Link>
              <Link className="hover:text-neutral-900" href="/profile">Profile</Link>
            </>
          ) : (
            <Link href="/login" className="rounded-full bg-neutral-900 px-4 py-2 text-white hover:bg-neutral-700">Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
