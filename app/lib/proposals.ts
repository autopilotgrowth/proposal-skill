import fs from 'fs'
import path from 'path'
import { BRAND } from '@/brand'

export interface ProposalModel {
  slug?: string
  design?: 'v3'
  client: string
  preparedFor?: string
  title?: string
  description?: string
  hero: Record<string, unknown>
  close: Record<string, unknown>
  [key: string]: unknown
}

export const LIVE = BRAND.liveProposalsBaseUrl

const CONTENT_DIR = path.join(process.cwd(), 'content')
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,80}$/

export function listProposalSlugs(): string[] {
  const slugs: string[] = []
  if (!fs.existsSync(CONTENT_DIR)) return slugs
  for (const entry of fs.readdirSync(CONTENT_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory() || !SLUG_RE.test(entry.name)) continue
    if (fs.existsSync(path.join(CONTENT_DIR, entry.name, 'model.json'))) {
      slugs.push(entry.name)
    }
  }
  return slugs.sort()
}

export function loadProposal(slug: string): ProposalModel | null {
  if (!SLUG_RE.test(slug)) return null
  const modelPath = path.join(CONTENT_DIR, slug, 'model.json')
  if (!fs.existsSync(modelPath)) return null
  const parsed = JSON.parse(fs.readFileSync(modelPath, 'utf-8')) as ProposalModel
  return { ...parsed, slug }
}
