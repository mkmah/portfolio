import type { Stage } from '~/fur/shapes'

/** The home page, one chapter at a time. Facts come from the 2026 CV. */
export interface Chapter {
  stage: Stage
  /** The dock link this chapter belongs to. */
  section?: 'career' | 'skills' | 'projects' | 'contact'
  kicker?: string
  title: string
  /** What stands between asterisks is set stronger. */
  text?: string
  /** Names for parts of the sculpture, in the order `labelPoints` gives them. */
  labels?: { name: string; detail?: string }[]
  link?: { label: string; href: string }
}

export const STORY: Chapter[] = [
  { stage: 'hero', title: 'I started with a screen. Now I build the mind behind it.' },
  {
    stage: 'cursor',
    section: 'career',
    kicker: '2015. College',
    title: 'It began with a cursor.',
    text: 'A Master of Computer Applications in Bhubaneswar. Three years of making it *do things*.',
  },
  {
    stage: 'screen',
    section: 'career',
    kicker: '2018. Frontend Developer, Quartic.ai',
    title: 'I gave it a screen.',
    text: 'Web apps for factories, in React and Redux. *The first thing you see showed up 40% faster.*',
  },
  {
    stage: 'layers',
    section: 'career',
    kicker: '2019. Promoted to SDE I',
    title: 'Then I went behind it.',
    text: 'Python and Go services that *cut page loads by 45%*, with older apps moved into containers.',
    labels: [
      { name: 'The screen', detail: 'React' },
      { name: 'The services', detail: 'Python, Go' },
      { name: 'The containers', detail: '10+ apps' },
    ],
  },
  {
    stage: 'pipeline',
    section: 'career',
    kicker: '2022. Promoted to SDE II',
    title: '10,000 sensors started talking.',
    text: 'readings a day, from factory to cloud. *Even when the network drops.*',
  },
  {
    stage: 'team',
    section: 'career',
    kicker: '2024. Promoted to SDE III',
    title: 'It took a team of six.',
    text: 'I led them, and *set the technical roadmap* for the cloud platform.',
  },
  {
    stage: 'mind',
    section: 'career',
    kicker: '2026. Senior AI Engineer, Newpage',
    title: 'Now it answers back.',
    text: 'A support agent for a global pharmaceutical client. *It runs entirely on Cloudflare.*',
    labels: [{ name: 'Workers' }, { name: 'AI Search' }, { name: 'Claude and GPT' }, { name: 'Workflows' }, { name: 'D1, KV, R2' }],
  },
  {
    stage: 'otto',
    section: 'projects',
    kicker: 'My own time',
    title: 'Otto. Your Mac, handled.',
    text: 'You talk or type. Otto looks at the screen, then *clicks and types to get it done*.',
  },
  {
    stage: 'lumen',
    section: 'projects',
    kicker: 'Going public soon',
    title: 'Lumen. Agents, face to face.',
    text: 'Traces, tool calls and approvals for any shadcn app. *Built on ui-sdk from Vercel Labs.*',
  },
  {
    stage: 'cardwatch',
    section: 'projects',
    kicker: 'Open source',
    title: 'cardwatch. Every total, checked.',
    text: 'Reads credit card statements from Gmail. *It all stays on your Mac.*',
    link: { label: 'See the code', href: 'https://github.com/mkmah/cardwatch' },
  },
  { stage: 'skills', section: 'skills', title: 'What I build with' },
  { stage: 'contact', section: 'contact', title: 'What should we build next?' },
]
