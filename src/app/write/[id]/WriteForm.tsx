"use client";
import { useEffect, useState } from "react";
import { isDemo } from "@/lib/demo";
import { createClient } from "@/lib/supabase/client";
export default function WriteForm({ id, name }: { id: string; name: string }) {
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (isDemo) return;
    createClient().auth.getSession().then(({data}) => {
      if (!data.session) setMsg("Sign in with your college email first, then send your letter.");
    });
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (isDemo) { setMsg("Demo mode: your letter would be sent anonymously now."); return; }
    const { error } = await createClient().rpc("send_letter", { receiver: id, body });
    setMsg(error ? error.message : "Sent. They will not know it was you.");
    if (!error) setBody("");
  }
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-tight">To {name}</h1>
      <p className="mt-2 leading-7 text-neutral-600">Anonymous to them. One letter to this person per day, and to at most 3 people a day.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <textarea required minLength={10} maxLength={2000} rows={10} value={body}
          onChange={e=>setBody(e.target.value)} placeholder="Write your letter…"
          className="w-full rounded-2xl border border-neutral-300 p-4 leading-7 outline-none focus:border-neutral-900" />
        <div className="flex items-center justify-between">
          <span className="text-sm text-neutral-500">{body.length}/2000</span>
          <button className="rounded-full bg-neutral-900 px-6 py-3 text-white hover:bg-neutral-700">Send anonymously</button>
        </div>
      </form>
      {msg && <p className="mt-4 text-sm text-neutral-600">{msg}</p>}
    </div>
  );
}
