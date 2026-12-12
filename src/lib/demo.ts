export type Person = { id: string; display_name: string; received_count: number; lovely_count: number };
export const demoPeople: Person[] = [
  { id: "demo-1", display_name: "Aarav Sharma", received_count: 24, lovely_count: 9 },
  { id: "demo-2", display_name: "Meera Singh", received_count: 31, lovely_count: 14 },
  { id: "demo-3", display_name: "Kabir Verma", received_count: 12, lovely_count: 5 },
  { id: "demo-4", display_name: "Ananya Gupta", received_count: 28, lovely_count: 17 },
  { id: "demo-5", display_name: "Rohan Patel", received_count: 9, lovely_count: 3 },
  { id: "demo-6", display_name: "Ishita Rao", received_count: 19, lovely_count: 11 },
];
export const RATINGS = [
  { value: "vulgar", label: "Vulgar", help: "Abusive, sexual or offensive" },
  { value: "unsettling", label: "Unsettling", help: "Made me uncomfortable" },
  { value: "poor", label: "Poor", help: "Careless, rude or low effort" },
  { value: "decent", label: "Decent", help: "Fine, but nothing special" },
  { value: "warm", label: "Warm", help: "Kind and thoughtful" },
  { value: "lovely", label: "Lovely", help: "Truly beautiful" },
] as const;
export const isDemo = !process.env.NEXT_PUBLIC_SUPABASE_URL;
