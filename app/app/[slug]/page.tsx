import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BRAND } from '@/brand'
import { LIVE, listProposalSlugs, loadProposal } from '@/lib/proposals'
import { composeStory } from '@/v3/compose'
import { ProposalV3 } from '@/v3/ProposalV3'

export const dynamicParams = false

export function generateStaticParams() {
  return listProposalSlugs().map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const model = loadProposal(slug)
  if (!model) {
    return { title: `Proposal not found · ${BRAND.name}`, robots: { index: false, follow: false } }
  }
  const title = model.title || `${model.client} x ${BRAND.name} · Growth Plan`
  const description = model.description || `Growth plan and interactive ROI model for ${model.client}.`
  const card = [{ url: `/${slug}/card.png`, width: 1200, height: 630, alt: title }]
  return {
    title,
    description,
    robots: { index: false, follow: false },
    metadataBase: new URL(LIVE),
    openGraph: { title, description, type: 'website', images: card },
    twitter: { card: 'summary_large_image', title, description, images: card },
  }
}

export default async function ProposalSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const model = loadProposal(slug)
  if (!model) notFound()
  return <ProposalV3 story={composeStory(model)} />
}
