"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isDemo } from "@/lib/demo";
import { createClient } from "@/lib/supabase/client";

export default function Profile() {
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [nameSet, setNameSet] = useState(false);
  const [savedName, setSavedName] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (isDemo) return;
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setMsg("Sign in first."); return; }
      setSignedIn(true);
      const { data: rows } = await supabase.rpc("my_profile");
      const profile = Array.isArray(rows) ? rows[0] : rows;
      if (profile?.name_set) { setName(profile.display_name); setSavedName(profile.display_name); setNameSet(true); }
    });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (isDemo) { setMsg("Demo mode: connect Supabase to set your real name."); return; }
    const { error } = await createClient().rpc("set_my_name", { new_name: name.trim() });
    if (error) { setMsg(error.message); return; }
    setSavedName(name.trim()); setNameSet(true);
    setMsg("Saved. This name is now public in the directory.");
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.push("/");
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-semibold tracking-tight">{nameSet ? "Your profile" : "Your name"}</h1>
      {nameSet ? (
        <p className="mt-2 leading-7 text-neutral-600">
          You are listed publicly as <span className="font-medium text-neutral-900">{savedName}</span>.
          You do not need to set your name again. Change it below only if you want a different public name.
        </p>
      ) : (
        <p className="mt-2 leading-7 text-neutral-600">
          This is the name everyone sees in the directory and on the leaderboard.
          Your college email is never shown. You appear in the directory only
          after you set your name.
        </p>
      )}
      <form onSubmit={submit} className="mt-8 space-y-4">
        <input required minLength={2} maxLength={60} value={name}
          onChange={e => setName(e.target.value)} placeholder="Your full name"
          className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-neutral-900" />
        <button className="w-full rounded-full bg-neutral-900 py-3 text-white hover:bg-neutral-700">
          {nameSet ? "Change name" : "Save name"}
        </button>
      </form>
      {msg && <p className="mt-4 text-sm text-neutral-600">{msg}</p>}
      {signedIn && (
        <button onClick={signOut} className="mt-8 text-sm text-neutral-500 hover:text-neutral-900">
          Sign out
        </button>
      )}
    </div>
  );
}
