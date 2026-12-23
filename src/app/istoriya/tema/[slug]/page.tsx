import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SectionView from "@/components/SectionView";
import { ISTORIYA_SECTIONS } from "@/content/istoriya";

export const dynamicParams = false;

export function generateStaticParams() {
  return ISTORIYA_SECTIONS.map((section) => ({ slug: section.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const section = ISTORIYA_SECTIONS.find((item) => item.slug === slug);
  if (!section) {
    return {};
  }
  return {
    title: `${section.title} — История`,
    description: `${section.description} Чек-лист из ${section.items.length} пунктов с короткой теорией, терминами и отметками уверенности.`,
  };
}

export default async function SectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const section = ISTORIYA_SECTIONS.find((item) => item.slug === slug);
  if (!section) {
    notFound();
  }
  return <SectionView key={`istoriya-${section.slug}`} subjectId="istoriya" slug={section.slug} />;
}
