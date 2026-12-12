"use client";
import { useEffect, useState } from "react";
import { RATINGS, isDemo } from "@/lib/demo";
import { createClient } from "@/lib/supabase/client";
type Letter = { id: string; body: string; created_at: string; rating: string | null };
const demoLetters: Letter[] = [
  { id: "l1", body: "You probably do not remember, but you helped me find the library on my first day. Thank you.", created_at: new Date().toISOString(), rating: null },
  { id: "l2", body: "Your presentation in class today was genuinely inspiring. Keep going.", created_at: new Date().toISOString(), rating: "warm" },
];
export default function Inbox() {
  const [letters, setLetters] = useState<Letter[]>(isDemo ? demoLetters : []);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (isDemo) return;
    createClient().auth.getSession().then(({data}) => {
      if (!data.session) setMsg("Sign in with your college email to see your inbox.");
    });
    createClient().from("inbox_letters").select("*").order("created_at",{ascending:false})
      .then(({data}) => { if (data) setLetters(data as Letter[]); });
  }, []);
  async function rate(id: string, rating: string) {
    setLetters(ls => ls.map(l => l.id === id ? { ...l, rating } : l));
    if (isDemo) { setMsg("Demo mode: rating saved locally."); return; }
    const { error } = await createClient().rpc("rate_letter", { letter: id, rating_value: rating });
    if (error) setMsg(error.message);
  }
  async function block(id: string) {
    if (!confirm("Block this anonymous sender forever?")) return;
    setLetters(ls => ls.filter(l => l.id !== id));
    if (isDemo) { setMsg("Demo mode: sender blocked."); return; }
    const supabase = createClient();
    const { error } = await supabase.rpc("block_sender", { letter: id });
    if (error) { setMsg(error.message); return; }
    const { data } = await supabase.from("inbox_letters").select("*").order("created_at",{ascending:false});
    if (data) setLetters(data as Letter[]);
    setMsg("Sender blocked. They cannot write to you again.");
  }
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Inbox</h1>
      <p className="mt-2 text-neutral-600">Letters sent to you. Senders are anonymous.</p>
      {msg && <p className="mt-4 text-sm text-neutral-600">{msg}</p>}
      <div className="mt-8 space-y-6">
        {letters.map(l => (
          <article key={l.id} className="rounded-2xl border border-neutral-200 p-5">
            <p className="leading-7">{l.body}</p>
            <p className="mt-3 text-xs text-neutral-400">{new Date(l.created_at).toLocaleDateString("en-IN")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {RATINGS.map(r => (
                <button key={r.value} title={r.help} onClick={() => rate(l.id, r.value)}
                  className={`rounded-full border px-3 py-1.5 text-sm ${l.rating === r.value
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-neutral-300 hover:border-neutral-900"}`}>{r.label}</button>
              ))}
              <button onClick={() => block(l.id)} className="rounded-full px-3 py-1.5 text-sm text-red-600 hover:bg-red-50">Block sender</button>
            </div>
          </article>
        ))}
        {letters.length === 0 && <p className="py-10 text-center text-neutral-500">No letters yet.</p>}
      </div>
    </div>
  );
}
