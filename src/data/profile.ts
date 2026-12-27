/** Everything the home page says about Manoj. Facts come from the 2026 CV. */

/** A month as a decimal year, so a role can be placed on a time axis. */
const month = (year: number, monthNumber: number) => year + (monthNumber - 1) / 12

export type Company = 'newpage' | 'quartic'

export interface Role {
  company: Company
  title: string
  /** Short form for the timeline, where the full title does not fit. */
  short: string
  from: number
  /** The month after the last one worked. */
  to: number
  dates: string
  points: string[]
}

export const COMPANIES: Record<Company, { name: string; word: string }> = {
  newpage: { name: 'Newpage Solutions', word: 'Newpage' },
  quartic: { name: 'Quartic.ai', word: 'Quartic.ai' },
}

/** Newest first, the order they are stacked on the timeline. */
export const ROLES: Role[] = [
  {
    company: 'newpage',
    title: 'Senior AI Engineer',
    short: 'Senior AI Engineer',
    from: month(2026, 3),
    to: month(2027, 1),
    dates: 'March 2026 to now',
    points: [
      'Forward deployed with the core technology team of a global pharmaceutical client.',
      'Building a support agent on Cloudflare and GenAI applications on AWS.',
    ],
  },
  {
    company: 'quartic',
    title: 'Software Development Engineer III',
    short: 'SDE III',
    from: month(2024, 4),
    to: month(2026, 1),
    dates: 'April 2024 to December 2025',
    points: ['Led a team of six engineers and set the technical roadmap for the cloud platform.'],
  },
  {
    company: 'quartic',
    title: 'Software Development Engineer II',
    short: 'SDE II',
    from: month(2022, 4),
    to: month(2024, 4),
    dates: 'April 2022 to March 2024',
    points: [
      'Built the pipeline from more than 10,000 factory sensors to the cloud, with Kafka, Spark and TimescaleDB.',
      'Built dashboards over more than 50 datasets from Snowflake and PostgreSQL.',
    ],
  },
  {
    company: 'quartic',
    title: 'Software Development Engineer I',
    short: 'SDE I',
    from: month(2019, 9),
    to: month(2022, 4),
    dates: 'September 2019 to March 2022',
    points: [
      'Built product features in React, Redux, Python and Go, and cut page load time by 45%.',
      'Moved more than 10 older applications to Docker and Kubernetes.',
    ],
  },
  {
    company: 'quartic',
    title: 'Frontend Developer',
    short: 'Frontend Developer',
    from: month(2018, 7),
    to: month(2019, 9),
    dates: 'July 2018 to August 2019',
    points: ['Built web applications in React and Redux, and improved First Contentful Paint by 40%.'],
  },
]

export const CAREER_START = ROLES[ROLES.length - 1].from
export const CAREER_END = ROLES[0].to

/** The stops a question makes in the support agent, clockwise from the top. */
export const AGENT_STOPS = [
  { name: 'TanStack Start on Workers', does: 'takes the question' },
  { name: 'AI Search and Vectorize', does: 'find what matters' },
  { name: 'Claude Sonnet 5.5 and GPT 6 Luna', does: 'write the reply' },
  { name: 'Workflows', does: 'run the jobs with several steps' },
  { name: 'D1, KV and R2', does: 'store it' },
]

export const PIPELINE = { sensors: 10_000, readingsPerSecond: 10_000 }

/** `key` is what the fur keycap says. In `line`, every second part is one of the items and gets its logo. */
export const SKILLS = [
  {
    key: 'AI',
    name: 'AI',
    line: ['Agents with ', 'LangGraph', ' and ', 'PydanticAI', '.'],
    items: ['AI agents', 'RAG', 'LangChain', 'PydanticAI', 'LangGraph', 'TanStack AI', 'Amazon Bedrock', 'Anthropic', 'OpenAI'],
  },
  {
    key: 'CF',
    name: 'Cloudflare',
    line: ['Running on Cloudflare ', 'Workers', ' and ', 'Workflows', '.'],
    items: ['Workers', 'AI Search', 'Vectorize', 'Workflows', 'D1', 'KV', 'R2'],
  },
  {
    key: 'API',
    name: 'Backend and cloud',
    line: ['Services in ', 'FastAPI', ', shipped with ', 'Docker', '.'],
    items: ['FastAPI', 'Django', 'GraphQL', 'gRPC', 'AWS ECS', 'Docker', 'Kubernetes', 'Helm'],
  },
  {
    key: 'UI',
    name: 'Frontend',
    line: ['Screens in ', 'React', ' and ', 'Next.js', '.'],
    items: ['React', 'Next.js', 'TanStack Start', 'Tailwind CSS', 'shadcn/ui'],
  },
  {
    key: 'DB',
    name: 'Data',
    line: ['Data in ', 'PostgreSQL', ' and ', 'Snowflake', '.'],
    items: ['PostgreSQL', 'TimescaleDB', 'Supabase', 'Kafka', 'Spark', 'Snowflake', 'CubeJS', 'Redis', 'MongoDB', 'Drizzle ORM'],
  },
  {
    key: '{ }',
    name: 'Languages',
    line: ['All of it in ', 'Python', ' and ', 'TypeScript', '.'],
    items: ['Python', 'TypeScript', 'JavaScript', 'Go'],
  },
  {
    key: 'TOOLS',
    name: 'Tools',
    line: ['Built in ', 'T3 Code', ' with ', 'Claude Code', '.'],
    items: ['T3 Code', 'Claude Code', 'Codex', 'Antigravity', 'Grok Build', 'OpenCode', 'Cursor', 'Raycast'],
  },
] as const

export type ShowcaseStage = 'otto' | 'lumen' | 'cardwatch'

export const SHOWCASE: { stage: ShowcaseStage; name: string; text: string; tech: string; link?: { label: string; href: string } }[] = [
  {
    stage: 'otto',
    name: 'Otto',
    text: 'A small companion for your Mac. You talk or type. Otto looks at the screen, then clicks and types to get it done.',
    tech: 'Swift, running on local models by default. MIT, built on Benson.',
  },
  {
    stage: 'lumen',
    name: 'Lumen',
    text: 'Built on ui-sdk, the headless UI library from Vercel Labs. Lumen gives agents their interface, with the trace, tool calls, approvals and streaming text ready for any shadcn app.',
    tech: 'React and Tailwind v4. MIT, going public soon.',
    link: { label: 'See ui-sdk', href: 'https://github.com/vercel-labs/ui' },
  },
  {
    stage: 'cardwatch',
    name: 'cardwatch',
    text: 'Reads Indian credit card statements from Gmail, checks that every total adds up, and tracks spending. It all stays on your Mac.',
    tech: 'Rust, with a web dashboard.',
    link: { label: 'See the code', href: 'https://github.com/mkmah/cardwatch' },
  },
]

export const MORE_PROJECTS = [
  { name: 'herdr-beads', text: 'A task board that sits beside your coding agents, in Rust.', href: 'https://github.com/mkmah/herdr-beads' },
  {
    name: 'herdr-frontier',
    text: "Your issue graph in the terminal, and what's ready to start next.",
    href: 'https://github.com/mkmah/herdr-frontier',
  },
  {
    name: 'code-doc-assistant',
    text: 'Ask about a codebase and get answers from its source.',
    href: 'https://github.com/mkmah/code-doc-assistant',
  },
  { name: 'ai-news-feed', text: 'Collects AI news, summarises it and emails a digest.', href: 'https://github.com/mkmah/ai-news-feed' },
  {
    name: 'T3 Code',
    text: "Merged fix, so the new chat composer blurs what's behind it.",
    href: 'https://github.com/pingdotgg/t3code/pull/65375',
  },
]

/** Every line of the CV that Ask my CV can quote. One fur ball each. */
export const CV_LINES: { from: string; text: string }[] = [
  {
    from: 'Newpage, Senior AI Engineer',
    text: 'Forward deployed engineer with the core technology team of a global pharmaceutical client.',
  },
  {
    from: 'Newpage, Senior AI Engineer',
    text: 'Build a support agent that runs entirely on Cloudflare, with TanStack Start deployed on Workers.',
  },
  {
    from: 'Newpage, Senior AI Engineer',
    text: 'Use AI Search and Vectorize for retrieval, Workflows for multi-step jobs, and D1, KV and R2 for storage.',
  },
  {
    from: 'Newpage, Senior AI Engineer',
    text: 'Use TanStack AI with Claude Sonnet 5.5 and GPT 6 Luna, and Drizzle ORM for database access.',
  },
  {
    from: 'Newpage, Senior AI Engineer',
    text: 'Build Python backends with FastAPI, LangChain and PydanticAI, running on ECS with models from Amazon Bedrock. The frontends use Next.js.',
  },
  { from: 'Quartic.ai', text: 'Industrial AI platform that manufacturers use to monitor and analyse production.' },
  { from: 'Quartic.ai, SDE III', text: 'Led a team of six engineers and set the technical roadmap for the cloud platform.' },
  {
    from: 'Quartic.ai, SDE II',
    text: 'Built the pipeline that sends readings from more than 10,000 factory sensors to the cloud, about 864 million a day, using Kafka, Spark and TimescaleDB.',
  },
  {
    from: 'Quartic.ai, SDE II',
    text: 'Made the factory-side service keep working through network outages. It saves readings to local files and sends them when the connection returns. A standby machine takes over if the main one fails.',
  },
  {
    from: 'Quartic.ai, SDE II',
    text: "Built the service to use only outbound connections, so factories don't have to open inbound ports.",
  },
  {
    from: 'Quartic.ai, SDE II',
    text: 'Built React and Highcharts dashboards for batch, recipe and sensor data, with a CubeJS layer that joins more than 50 datasets from Snowflake and PostgreSQL.',
  },
  {
    from: 'Quartic.ai, SDE I',
    text: 'Built product features in React, Redux, Python and Go. Cut page load time by 45% by splitting the JavaScript bundle and speeding up backend calls.',
  },
  { from: 'Quartic.ai, SDE I', text: 'Moved more than 10 older applications to Docker and Kubernetes for consistent deployments.' },
  {
    from: 'Quartic.ai, Frontend Developer',
    text: 'Built web applications in React and Redux, and improved First Contentful Paint by 40%.',
  },
  // The tools are not on the CV.
  ...SKILLS.filter((group) => group.key !== 'TOOLS').map((group) => ({ from: `Skills, ${group.name}`, text: group.items.join(', ') })),
  { from: 'Education', text: 'Master of Computer Applications, 2015 to 2018, Odisha University of Technology and Research, Bhubaneswar.' },
]

export const CV_QUESTIONS = [
  'Have you led a team?',
  'What runs on Cloudflare?',
  'How do you handle an outage?',
  'Did you make anything faster?',
]
