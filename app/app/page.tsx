import Link from 'next/link'
import { BRAND } from '@/brand'
import { listProposalSlugs, loadProposal } from '@/lib/proposals'

export default function ProposalsIndexPage() {
  const slugs = listProposalSlugs()
  return (
    <main className="min-h-screen bg-[#06070b] text-zinc-100 flex items-center justify-center px-6 py-16">
      <div className="max-w-lg w-full space-y-6">
        <div>
          <p className="text-sm text-amber-400 font-medium">{BRAND.name}</p>
          <h1 className="text-2xl font-semibold mt-1">Proposals</h1>
          <p className="text-sm text-zinc-400 mt-2">
            Each proposal lives in one JSON file and renders as an interactive page, presenter deck, and Letter PDF.
          </p>
        </div>
        <ul className="space-y-3">
          {slugs.map((slug) => {
            const model = loadProposal(slug)
            return (
              <li key={slug} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-white">{model?.client || slug}</div>
                  <div className="text-xs text-zinc-400">/{slug}</div>
                </div>
                <div className="flex gap-2 text-xs">
                  <Link href={`/${slug}`} className="px-3 py-1.5 rounded-md bg-amber-400 text-black font-medium">Page</Link>
                  <Link href={`/${slug}/call`} className="px-3 py-1.5 rounded-md border border-zinc-700 text-zinc-200">Call</Link>
                  <Link href={`/${slug}/print`} className="px-3 py-1.5 rounded-md border border-zinc-700 text-zinc-200">Print</Link>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </main>
  )
}
