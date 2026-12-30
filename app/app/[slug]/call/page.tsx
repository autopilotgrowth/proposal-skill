import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BRAND } from '@/brand'
import { listProposalSlugs, loadProposal } from '@/lib/proposals'
import { composeStory } from '@/v3/compose'
import { ProposalV3 } from '@/v3/ProposalV3'

export const dynamicParams = false

export function generateStaticParams() {
  return listProposalSlugs().map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const model = loadProposal((await params).slug)
  return {
    title: model ? `${model.client} x ${BRAND.name}` : BRAND.name,
    robots: { index: false, follow: false },
  }
}

export default async function CallPage({ params }: { params: Promise<{ slug: string }> }) {
  const model = loadProposal((await params).slug)
  if (!model) notFound()
  return <ProposalV3 story={composeStory(model)} present />
}
