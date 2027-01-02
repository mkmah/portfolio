import type { Stage } from '~/fur/shapes'

export interface Chapter {
  stage: Stage
  section?: 'career' | 'skills' | 'projects' | 'contact'
  kicker?: string
  title: string
  text?: string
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
    kicker: 'Open source, early and experimental',
    title: 'Otto. Your Mac, handled.',
    text: 'Talk or type. Otto works your apps and talks back. *Cut in any time, and it changes course.*',
    link: { label: 'See the code', href: 'https://github.com/mkmah/otto' },
  },
  {
    stage: 'lumen',
    section: 'projects',
    kicker: 'Going public soon',
    title: 'Lumen. Agents, face to face.',
    text: 'Traces, tool calls and approvals for any shadcn app. *Built on ui-sdk from Vercel Labs.*',
  },
  {
    stage: 'pocket',
    section: 'projects',
    kicker: 'Open source',
    title: 'Pocket. Every total, checked.',
    text: 'Cards, UPI, bank transfers and orders, from Gmail to one dashboard. *Only its Discord messages leave your Mac.*',
    link: { label: 'See the code', href: 'https://github.com/mkmah/cardwatch' },
  },
  { stage: 'skills', section: 'skills', title: 'What I build with' },
  { stage: 'contact', section: 'contact', title: 'What should we build next?' },
]
