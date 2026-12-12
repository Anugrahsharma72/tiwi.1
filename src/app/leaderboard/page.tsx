"use client";
import { useEffect, useState } from "react";
import { demoPeople, isDemo, type Person } from "@/lib/demo";
import { createClient } from "@/lib/supabase/client";
export default function Leaderboard() {
  const [people, setPeople] = useState<Person[]>(isDemo ? [...demoPeople].sort((a,b)=>b.lovely_count-a.lovely_count) : []);
  useEffect(() => {
    if (isDemo) return;
    createClient().from("public_profiles").select("*").order("lovely_count",{ascending:false}).order("display_name").limit(50)
      .then(({data}) => { if (data) setPeople(data as Person[]); });
  }, []);
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Leaderboard</h1>
      <p className="mt-2 text-neutral-600">Ranked only by Lovely letters — the highest rating a receiver can give.</p>
      <ol className="mt-8 divide-y divide-neutral-200">
        {people.map((p,i) => (
          <li key={p.id} className="flex items-center justify-between gap-4 py-4">
            <p><span className="mr-4 text-neutral-400">{i+1}</span><span className="font-medium">{p.display_name}</span></p>
            <p className="text-sm text-neutral-600">{p.lovely_count} lovely · {p.received_count} received</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
