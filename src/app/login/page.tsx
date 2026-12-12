"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isDemo } from "@/lib/demo";
import { createClient } from "@/lib/supabase/client";
const DOMAIN = process.env.NEXT_PUBLIC_COLLEGE_EMAIL_DOMAIN || "iiita.ac.in";

export default function Login() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [msg, setMsg] = useState("");
  const router = useRouter();

  useEffect(() => {
    const err = new URLSearchParams(location.search).get("error");
    if (err) setMsg(err);
  }, []);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.endsWith("@" + DOMAIN)) {
      setMsg(`Only @${DOMAIN} college emails can join Tiwi.`); return;
    }
    if (isDemo) { setMsg("Demo mode: connect Supabase to enable real sign-in."); return; }
    const { error } = await createClient().auth.signInWithOtp({
      email: cleanEmail,
      options: { emailRedirectTo: `${location.origin}/auth/callback` },
    });
    if (error) { setMsg(error.message); return; }
    setSent(true);
    setMsg("Check your college inbox. Enter the 6-digit code from the email here.");
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code.trim(),
      type: "email",
    });
    if (error) { setMsg(error.message); return; }
    const { data } = await supabase.rpc("my_profile");
    const profile = Array.isArray(data) ? data[0] : data;
    router.push(profile && !profile.name_set ? "/profile" : "/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 leading-7 text-neutral-600">Use your college email. We will send you a 6-digit sign-in code. Your email is never shown to anyone.</p>
      {!sent ? (
        <form onSubmit={sendCode} className="mt-8 space-y-4">
          <input type="email" required value={email} onChange={e=>setEmail(e.target.value)}
            placeholder={`you@${DOMAIN}`}
            className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-neutral-900" />
          <button className="w-full rounded-full bg-neutral-900 py-3 text-white hover:bg-neutral-700">Send sign-in code</button>
        </form>
      ) : (
        <form onSubmit={verifyCode} className="mt-8 space-y-4">
          <input required inputMode="numeric" autoComplete="one-time-code" maxLength={6}
            value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,""))}
            placeholder="6-digit code"
            className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-center text-2xl tracking-[0.4em] outline-none focus:border-neutral-900" />
          <button className="w-full rounded-full bg-neutral-900 py-3 text-white hover:bg-neutral-700">Sign in</button>
          <button type="button" onClick={()=>{setSent(false);setCode("");setMsg("");}}
            className="w-full text-sm text-neutral-500 hover:text-neutral-900">Use a different email or resend</button>
        </form>
      )}
      {msg && <p className="mt-4 text-sm text-neutral-600">{msg}</p>}
    </div>
  );
}
