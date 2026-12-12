import WriteForm from "./WriteForm";
export default async function Write({ params, searchParams }:
  { params: Promise<{ id: string }>; searchParams: Promise<{ name?: string }> }) {
  const { id } = await params;
  const { name } = await searchParams;
  return <WriteForm id={id} name={name || "them"} />;
}
export const instant = false;
