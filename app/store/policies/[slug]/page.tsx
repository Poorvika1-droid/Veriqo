import { notFound } from "next/navigation";
import { readState } from "@/lib/store";

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const policy = readState().merchants[0].policies.find((p) => p.slug === slug);
  if (!policy) notFound();

  return (
    <article className="max-w-2xl">
      <p className="text-xs uppercase tracking-[0.16em] text-[#8a5a2a]">Policy</p>
      <h1 className="serif mt-3 text-5xl">{policy.title}</h1>
      {policy.published && policy.body ? (
        <p className="mt-6 whitespace-pre-line text-lg leading-relaxed text-[#5c4c3a]">{policy.body}</p>
      ) : (
        <p className="mt-6 text-lg text-[#8a5a2a]">This policy is not published on the live origin.</p>
      )}
      <p className="mt-8 text-xs uppercase tracking-[0.16em] text-[#6b5844]">Updated {policy.updatedAt}</p>
    </article>
  );
}
