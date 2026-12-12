"use client";
import { useEffect, useState } from "react";
import { isDemo } from "@/lib/demo";
import { createClient } from "@/lib/supabase/client";

type Sent = { receiver_name: string; rating: string | null; created_at: string };
type Stats = { total_sent: number; total_received: number; vulgar: number; unsettling: number; poor: number; decent: number; warm: number; lovely: number; unrated: number };

const demoSent: Sent[] = [
  { receiver_name: "Demo Receiver", rating: "lovely", created_at: new Date().toISOString() },
  { receiver_name: "Another Person", rating: null, created_at: new Date().toISOString() },
];
const demoStats: Stats = { total_sent: 2, total_received: 3, vulgar: 0, unsettling: 0, poor: 0, decent: 0, warm: 0, lovely: 1, unrated: 1 };

export default function MyLetters() {
  const [sent, setSent] = useState<Sent[]>(isDemo ? demoSent : []);
  const [stats, setStats] = useState<Stats | null>(isDemo ? demoStats : null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (isDemo) return;
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) setMsg("Sign in to see your letters and ratings.");
    });
    supabase.rpc("my_sent_letters").then(({ data, error }) => {
      if (data) setSent(data as Sent[]);
      if (error) setMsg(error.message);
    });
    supabase.rpc("my_stats").then(({ data, error }) => {
      const row = Array.isArray(data) ? data[0] : data;
      if (row) setStats(row as Stats);
      if (error) setMsg(error.message);
    });
  }, []);

  const ratingRows: [string, number][] = stats ? [
    ["Lovely", stats.lovely], ["Warm", stats.warm], ["Decent", stats.decent],
    ["Poor", stats.poor], ["Unsettling", stats.unsettling], ["Vulgar", stats.vulgar],
    ["Not rated yet", stats.unrated],
  ] : [];

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">My letters</h1>
      <p className="mt-2 text-neutral-600">Only you can see this page: whom you wrote to, and how your letters were rated.</p>
      {msg && <p className="mt-4 text-sm text-neutral-600">{msg}</p>}

      {stats && (
        <div className="mt-8">
          <div className="flex gap-8 text-sm">
            <p><span className="text-2xl font-semibold">{stats.total_sent}</span><br /><span className="text-neutral-500">letters sent</span></p>
            <p><span className="text-2xl font-semibold">{stats.total_received}</span><br /><span className="text-neutral-500">letters received</span></p>
          </div>
          <h2 className="mt-8 text-lg font-medium">Ratings your letters received</h2>
          <div className="mt-3 divide-y divide-neutral-100">
            {ratingRows.map(([label, count]) => (
              <div key={label} className="flex items-center justify-between py-2.5 text-sm">
                <span className={label === "Vulgar" && count > 0 ? "text-red-600" : ""}>{label}</span>
                <span className="font-medium">{count}</span>
              </div>
            ))}
          </div>
          {stats.vulgar > 0 && (
            <p className="mt-3 text-sm text-red-600">More than 3 Vulgar flags bans the account. You have {stats.vulgar}.</p>
          )}
        </div>
      )}

      <h2 className="mt-10 text-lg font-medium">Whom you sent letters to</h2>
      <div className="mt-3 divide-y divide-neutral-100">
        {sent.map((s, i) => (
          <div key={i} className="flex items-center justify-between py-3 text-sm">
            <span>{s.receiver_name}</span>
            <span className="text-neutral-500">
              {new Date(s.created_at).toLocaleDateString("en-IN")} ·{" "}
              <span className="capitalize text-neutral-900">{s.rating || "not rated yet"}</span>
            </span>
          </div>
        ))}
        {sent.length === 0 && <p className="py-8 text-center text-neutral-500">You have not sent any letters yet.</p>}
      </div>
    </div>
  );
}
