import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SectionView from "@/components/SectionView";
import { OBSHCHESTVO_SECTIONS, getSection } from "@/content/obschestvo";

export const dynamicParams = false;

export function generateStaticParams() {
  return OBSHCHESTVO_SECTIONS.map((section) => ({ slug: section.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const section = getSection(slug);
  if (!section) {
    return {};
  }
  return {
    title: `${section.title} — Обществознание`,
    description: `${section.description} Чек-лист из ${section.items.length} пунктов с короткой теорией, терминами и отметками уверенности.`,
  };
}

export default async function SectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const section = getSection(slug);
  if (!section) {
    notFound();
  }
  return <SectionView key={section.slug} slug={section.slug} />;
}
