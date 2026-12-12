"use client";
import { useEffect, useState } from "react";
import { isDemo } from "@/lib/demo";
import { createClient } from "@/lib/supabase/client";
type Row = { letter_id: string; sender_name: string; sender_email: string; receiver_name: string; receiver_email: string; rating: string | null; created_at: string; sender_banned: boolean; sender_vulgar_flags: number; sender_id: string; flagged_body: string | null };
const demoRows: Row[] = [
  { letter_id:"1", sender_id:"s1", sender_name:"Demo Sender", sender_email:"demo@iiita.ac.in", receiver_name:"Demo Receiver", receiver_email:"receiver@iiita.ac.in", rating:"lovely", created_at:new Date().toISOString(), sender_banned:false, sender_vulgar_flags:0, flagged_body:null },
  { letter_id:"2", sender_id:"s2", sender_name:"Banned Demo User", sender_email:"banned@iiita.ac.in", receiver_name:"Demo Receiver", receiver_email:"receiver@iiita.ac.in", rating:"vulgar", created_at:new Date().toISOString(), sender_banned:true, sender_vulgar_flags:4, flagged_body:"(demo flagged letter text would appear here for admins)" },
];
export default function Admin() {
  const [rows, setRows] = useState<Row[]>(isDemo ? demoRows : []);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (isDemo) return;
    createClient().auth.getSession().then(({data}) => {
      if (!data.session) setMsg("Sign in first. Only admin accounts can see this data.");
    });
    createClient().from("admin_letters").select("*").order("created_at",{ascending:false}).limit(100)
      .then(({data,error}) => { if (data) setRows(data as Row[]); if (error) setMsg(error.message); });
  }, []);
  async function unban(userId: string) {
    if (isDemo) { setRows(rs => rs.map(r => r.sender_id===userId ? {...r,sender_banned:false,sender_vulgar_flags:0} : r)); setMsg("Demo mode: user restored, flags cleared."); return; }
    const { error } = await createClient().rpc("admin_unban", { target: userId, clear_flags: true });
    setMsg(error ? error.message : "User restored and flags cleared.");
  }
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Admin</h1>
      <p className="mt-2 leading-7 text-neutral-600">Who sent to whom, ratings and bans. Letter content stays hidden unless rated Vulgar, when it is shown here so you can verify the flag before restoring or keeping a ban. Only admin accounts can open this data.</p>
      {msg && <p className="mt-4 text-sm text-neutral-600">{msg}</p>}
      <div className="mt-8 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-neutral-200 text-neutral-500">
            <th className="py-3 pr-4 font-medium">Sender</th><th className="py-3 pr-4 font-medium">Receiver</th>
            <th className="py-3 pr-4 font-medium">Rating</th><th className="py-3 pr-4 font-medium">Vulgar flags</th><th className="py-3 font-medium">Action</th>
          </tr></thead>
          <tbody>{rows.map(r => (
            <tr key={r.letter_id} className="border-b border-neutral-100">
              <td className="py-3 pr-4">{r.sender_name}<span className="block text-xs text-neutral-500">{r.sender_email}</span>{r.sender_banned && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-600">banned</span>}</td>
              <td className="py-3 pr-4">{r.receiver_name}<span className="block text-xs text-neutral-500">{r.receiver_email}</span></td>
              <td className="py-3 pr-4"><span className="capitalize">{r.rating || "—"}</span>{r.flagged_body && <p className="mt-1 max-w-xs whitespace-pre-wrap text-xs normal-case text-neutral-500">{r.flagged_body}</p>}</td>
              <td className="py-3 pr-4">{r.sender_vulgar_flags}</td>
              <td className="py-3">{r.sender_banned &&
                <button onClick={() => unban(r.sender_id)} className="rounded-full border border-neutral-900 px-3 py-1.5 hover:bg-neutral-900 hover:text-white">Restore user</button>}</td>
            </tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
