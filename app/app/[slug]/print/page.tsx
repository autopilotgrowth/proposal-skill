import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LIVE, listProposalSlugs, loadProposal } from '@/lib/proposals'
import { composeStory } from '@/v3/compose'
import { Print } from '@/v3/pdf/Print'

export const dynamicParams = false

export function generateStaticParams() {
  return listProposalSlugs().map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return { title: loadProposal((await params).slug)?.title, robots: { index: false, follow: false } }
}

export default async function PrintPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const model = loadProposal(slug)
  if (!model) notFound()
  return <Print story={composeStory(model)} live={`${LIVE}/${slug}`} />
}
