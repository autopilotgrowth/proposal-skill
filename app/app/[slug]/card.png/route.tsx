import { listProposalSlugs, loadProposal } from '@/lib/proposals'
import { drawCard } from '@/v3/card'
import { composeStory } from '@/v3/compose'

export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return listProposalSlugs().map((slug) => ({ slug }))
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const model = loadProposal((await params).slug)
  return model ? drawCard(composeStory(model)) : new Response(null, { status: 404 })
}
