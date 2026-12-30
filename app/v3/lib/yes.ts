import { BRAND } from '@/brand'
import type { Then } from '../types'

/** A phrase in the email. `mine` marks what the buyer chose on the page, `blank` what they fill in on paper. */
export interface Bit {
  text: string
  mine?: boolean
  blank?: boolean
}

interface Choices {
  option?: { name: string; price: string; ads?: string; then?: Then }
  /** "January 4" */
  week?: string
  choices: Array<{ label: string; value: string }>
  greeting: string
  /** The proposal has one option, so there was nothing to pick. */
  only?: boolean
}

const said = (text: string): Bit => ({ text })
const mine = (text: string): Bit => ({ text, mine: true })
const blank: Bit = { text: '____', blank: true }

/** It repeats what happens after the launch, so the terms are agreed in the buyer's own email, and where the choice is theirs
 *  it asks for that call. With no price on the page there is nothing to agree to yet, so the same email asks to talk. */
function letter(option: Choices['option'], details: Bit[][], greeting: string, only?: boolean): Bit[][] {
  const { then } = option ?? {}
  const later = then && !then.decide && `, then ${then.price} from ${then.from}${then.once ? `, once ${then.once}` : ''}${then.stop ? `${then.once ? ',' : ''} unless we stop by ${then.stop}` : ''}`
  return [
    [said(`Hey ${BRAND.senderFirstName},`)],
    option ? [said(only ? 'We’re in. ' : 'We’re in. Our pick is '), mine(option.name), said(`: ${option.price}${option.ads ? ' plus ad spend' : ''}${later || ''}.`)] : [said('I’ve read the plan and I’d like to talk it through.')],
    ...details,
    [said(option ? `Please send the agreement${then?.decide ? `, and book our ${then.decide} call to pick what comes next` : ''}.` : 'When works for you?')],
    greeting ? [said(greeting)] : [],
  ].filter((p) => p.length)
}

/** The email that says yes, already written, so the buyer only presses send. One paragraph a row. */
export function yes({ option, week, choices, greeting, only }: Choices): Bit[][] {
  const start = option && week ? [said('Let’s kick off the week of '), mine(week), said('.')] : []
  const rest = choices.flatMap((c, i) => [said(`${start.length || i ? ' ' : ''}${c.label}: `), mine(c.value), said('.')])
  return letter(option, [[...start, ...rest]], greeting, only)
}

/** The same email for paper, where nothing can be tapped: each choice is a blank beside what they can choose from. */
export const yesToFill = ({ option, dated, choices, greeting, only }: { option: Choices['option']; dated: boolean; choices: Array<{ label: string; options: string[] }>; greeting: string; only?: boolean }) =>
  letter(option, [option && dated ? [said('Let’s kick off the week of '), blank] : [], ...choices.map((c) => [said(`${c.label} (${or(c.options)}): `), blank])], greeting, only)

export const yesText = (email: Bit[][]) => email.map((p) => p.map((b) => b.text).join('')).join('\n\n')
export const yesSubject = (client: string, option?: Choices['option']) => `${client}: ${option ? 'let’s start' : 'let’s talk it through'}`

const mail = (to: string, subject: string, body = '') => `mailto:${to}?subject=${encodeURIComponent(subject)}${body && `&body=${encodeURIComponent(body)}`}`
export const yesLink = (to: string, client: string, email: Bit[][], option?: Choices['option']) => mail(to, yesSubject(client, option), yesText(email))

/** For the reader who still has a question: an empty email that already says which plan it is about. */
export const askLink = (to: string, client: string) => mail(to, `A question about the ${client} plan`)

/** For the reader who wants to hear it from somebody else first. `callers` are first names. A client's time is asked for once
 *  the buyer means it, so the email says what comes after the call. */
export const introLink = (to: string, client: string, callers: string[], greeting: string) =>
  mail(to, `${client}: an introduction first`, [`Hey ${BRAND.senderFirstName},`, `Could you introduce me to ${or(callers.slice(0, 3))}? I’d like to hear how it went for them. If that goes well, we’re ready to start.`, greeting].filter(Boolean).join('\n\n'))

/** "California, Texas and Nevada" */
const listed = (word: string) => (list: string[]) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} ${word} ${list[list.length - 1]}`)
export const and = listed('and')
export const or = listed('or')
