"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { demoPeople, isDemo, type Person } from "@/lib/demo";
import { createClient } from "@/lib/supabase/client";

export default function Home() {
  const [people, setPeople] = useState<Person[]>(isDemo ? demoPeople : []);
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (isDemo) return;
    const t = setTimeout(() => {
      let q = createClient().from("public_profiles").select("*")
        .order("display_name").limit(100);
      const term = query.trim().replace(/[%_\\]/g, "\\$&");
      if (term) q = q.ilike("display_name", `%${term}%`);
      q.then(({ data }) => { if (data) setPeople(data as Person[]); });
    }, 250);
    return () => clearTimeout(t);
  }, [query]);
  const shown = useMemo(() => people.filter(p =>
    p.display_name.toLowerCase().includes(query.toLowerCase())), [people, query]);
  return (
    <div>
      <h1 className="text-4xl font-semibold tracking-tight">Write a letter.<br />Stay anonymous.</h1>
      <p className="mt-4 max-w-xl leading-7 text-neutral-600">
        Choose someone from IIIT Allahabad and send them a letter. They will never
        see who sent it. You can write to at most 3 people a day, once each.
      </p>
      {isDemo && <p className="mt-4 rounded-lg bg-neutral-100 px-4 py-3 text-sm text-neutral-600">
        Demo mode: connect Supabase (see README) to go live with real accounts.</p>}
      <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search a name"
        className="mt-8 w-full rounded-full border border-neutral-300 px-5 py-3 outline-none focus:border-neutral-900" />
      <ul className="mt-4 divide-y divide-neutral-200">
        {shown.map(p => (
          <li key={p.id} className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="font-medium">{p.display_name}</p>
              <p className="text-sm text-neutral-500">{p.received_count} letters received · {p.lovely_count} lovely letters</p>
            </div>
            <Link href={`/write/${p.id}?name=${encodeURIComponent(p.display_name)}`}
              className="rounded-full border border-neutral-900 px-4 py-2 text-sm hover:bg-neutral-900 hover:text-white">
              Write</Link>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="py-10 text-center text-neutral-500">No one by that name yet.</p>}
    </div>
  );
}
