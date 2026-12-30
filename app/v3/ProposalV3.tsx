import './v3.css'
import type { ReactNode } from 'react'
import { BRAND } from '@/brand'
import type { Chapter, Screen, Story } from './types'
import { Chrome } from './Chrome'
import { headline } from './lib/measure'
import { passOn } from './lib/summary'
import { cx, Mark, tones, TwoTone, Whole } from './ui/base'
import { MOTION_BOOT, MotionRoot } from './ui/motion'
import { Paints } from './ui/Paints'
import { Share } from './ui/Share'
import { CoverScreen } from './exhibits/Cover'
import { Glance } from './exhibits/Glance'
import { Asks, Included } from './exhibits/Included'
import { System } from './exhibits/System'
import { Stack } from './exhibits/Stack'
import { Hire } from './exhibits/Hire'
import { Market } from './exhibits/Market'
import { Targets } from './exhibits/Targets'
import { Proof } from './exhibits/Proof'
import { Voices } from './exhibits/Voices'
import { Work } from './exhibits/Work'
import { Bench } from './exhibits/Bench'
import { Gap } from './exhibits/Gap'
import { Journey } from './exhibits/Journey'
import { Numbers } from './exhibits/Numbers'
import { Price } from './exhibits/Price'
import { Guarantee } from './exhibits/Guarantee'
import { People } from './exhibits/People'
import { Start } from './exhibits/Start'
import { DataTable, Faq, Funnel } from './exhibits/More'

/** The proposal, version 3. `story` comes from `compose.ts`; see README.md for the idea and the rules. */
export function ProposalV3({ story, present }: { story: Story; present?: boolean }) {
  const chapters = present ? recapped(story.chapters) : story.chapters
  const share = passOn(story)
  const links = chapters.filter((c) => c.id !== 'close').map(({ id, nav }) => ({ id, nav, call: false }))
  const answers = story.appendix.find((s) => s.kind === 'faq')
  if (answers) links.push({ id: answers.id, nav: 'Answers', call: true })
  return (
    <div className="pv">
      <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT }} />
      <Paints />
      <Chrome links={links} forName={story.clientLogo ? story.preparedFor : story.forName} client={story.client} logo={story.clientLogo} present={present} />
      <main>
        <CoverScreen story={story} />
        {chapters.map((chapter) => (
          <div key={chapter.id} data-chapter={chapter.id}>
            {chapter.screens.map((s) => (
              <ScreenShell key={s.id} screen={s} act={s.kind === 'glance' && <Share {...share} className="pv-btn is-quiet is-small" />}>
                {s.kind === 'start' ? <Start {...s} share={share} /> : exhibit(s, story)}
              </ScreenShell>
            ))}
          </div>
        ))}
        {story.appendix.length > 0 && (
          <div className="pv-back" data-chapter="appendix">
            {story.appendix.map((s) => (
              <ScreenShell key={s.id} screen={s} back>
                {exhibit(s, story)}
              </ScreenShell>
            ))}
          </div>
        )}
      </main>
      <footer className="pv-end">
        <div className="pv-wrap">
          <span>
            <Mark /> {BRAND.name}
          </span>
          <a href={BRAND.siteUrl}>{BRAND.siteLabel}</a>
        </div>
      </footer>
      <MotionRoot />
    </div>
  )
}

const RECAP = 'recap'
/** What a call leaves out. The summary stays folded, because the screens after it do that job one at a time. Quotes, the team
 *  and its questions are for someone reading alone: `Chrome` folds them too, until their chapter is picked in the menu. Nothing
 *  folds past the last screen, because a presenter only goes there for an answer. */
const alone = (s: Screen) => (s.kind === 'glance' && s.id !== RECAP ? 'summary' : s.kind === 'voices' || s.kind === 'people' || s.kind === 'faq' ? 'aside' : undefined)

/** On a call the same summary comes last: the one screen to leave up while you talk about starting. */
function recapped(chapters: Chapter[]): Chapter[] {
  const summary = chapters.flatMap((c) => c.screens).find((s) => s.kind === 'glance')
  if (!summary || !chapters.some((c) => c.id === 'close')) return chapters
  return chapters
    .map((c) => {
      if (c.id === 'close') return { ...c, screens: [{ ...summary, id: RECAP, title: 'Plan summary' }, ...c.screens] }
      const rest = c.screens.filter((s) => s !== summary)
      return rest.length === c.screens.length ? c : { ...c, screens: rest.map((s, i) => (i === 0 ? { ...s, id: c.id } : s)) }
    })
    .filter((c) => c.screens.length > 0)
}

/** Each tone of a title takes its own line when it fits one, so a headline never turns in the middle of a phrase. So does a
 *  title of one tone with nothing beside it. The room is what a laptop gives it, in the page's own units: the full width, or
 *  what the lede beside it leaves. */
function ownLines(title: string, lede: number) {
  const room = lede > 34 ? 740 : lede ? 792 : 1240
  const parts = tones(title)
  return (parts.length === 2 || (parts.length === 1 && !lede)) && parts.every((t) => headline(t.text.trim()) * 50 < room)
}

function ScreenShell({ screen, back, act, children }: { screen: Screen; back?: boolean; act?: ReactNode; children: ReactNode }) {
  /* On the last screen the lede is what happens once they press send, so it stands under that button. */
  const lede = screen.kind === 'start' ? undefined : screen.lede
  const words = lede?.split(/\s+/).length ?? 0
  const lines = ownLines(screen.title, words)
  return (
    <section id={screen.id} className={cx('pv-screen', `pv-is-${screen.kind}`, screen.note && 'has-note')} data-screen data-alone={back ? undefined : alone(screen)} data-appendix={back ? 'true' : undefined}>
      <div className="pv-wrap">
        <div className={cx('pv-head', words > 0 && 'has-lede', words > 34 && 'is-wordy', lines && 'is-lines', Boolean(act) && 'has-act')} data-rise>
          <h2>
            <TwoTone text={screen.title} lines={lines} />
          </h2>
          {lede && <p className="pv-lede"><Whole text={lede} /></p>}
          {act}
        </div>
        {children}
        {screen.note && <p className="pv-note">{screen.note}</p>}
      </div>
    </section>
  )
}

function exhibit(s: Screen, story: Story): ReactNode {
  switch (s.kind) {
    case 'glance':
      return <Glance story={story} />
    case 'asks':
      return <Asks {...s} />
    case 'system':
      return <System {...s} />
    case 'included':
      return <Included {...s} />
    case 'stack':
      return <Stack {...s} />
    case 'hire':
      return <Hire {...s} />
    case 'market':
      return <Market {...s} />
    case 'targets':
      return <Targets {...s} />
    case 'proof':
      return <Proof {...s} />
    case 'work':
      return <Work {...s} />
    case 'voices':
      return <Voices {...s} />
    case 'gap':
      return <Gap {...s} />
    case 'journey':
      return <Journey {...s} client={story.client} />
    case 'bench':
      return <Bench {...s} />
    case 'funnel':
      return <Funnel {...s} />
    case 'numbers':
      return <Numbers {...s} />
    case 'price':
      return <Price {...s} />
    case 'guarantee':
      return <Guarantee {...s} />
    case 'people':
      return <People {...s} />
    case 'faq':
      return <Faq {...s} />
    case 'table':
      return <DataTable {...s} />
  }
}
