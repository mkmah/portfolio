/** What Manoj has worked with and on. Facts come from the 2026 CV. */

export const PIPELINE = { sensors: 10_000, readingsPerSecond: 10_000 }

/** Every second part of a `line` is one of the tools. */
export const SKILLS = [
  {
    name: 'AI',
    line: ['Agents with ', 'LangGraph', ' and ', 'PydanticAI', '.'],
    items: ['AI agents', 'RAG', 'LangChain', 'PydanticAI', 'LangGraph', 'TanStack AI', 'Amazon Bedrock', 'Anthropic', 'OpenAI'],
  },
  {
    name: 'Cloudflare',
    line: ['Running on Cloudflare ', 'Workers', ' and ', 'Workflows', '.'],
    items: ['Workers', 'AI Search', 'Vectorize', 'Workflows', 'D1', 'KV', 'R2'],
  },
  {
    name: 'Backend and cloud',
    line: ['Services in ', 'FastAPI', ', shipped with ', 'Docker', '.'],
    items: ['FastAPI', 'Django', 'GraphQL', 'gRPC', 'AWS ECS', 'Docker', 'Kubernetes', 'Helm'],
  },
  {
    name: 'Frontend',
    line: ['Screens in ', 'React', ' and ', 'Next.js', '.'],
    items: ['React', 'Next.js', 'TanStack Start', 'Tailwind CSS', 'shadcn/ui'],
  },
  {
    name: 'Data',
    line: ['Data in ', 'PostgreSQL', ' and ', 'Snowflake', '.'],
    items: ['PostgreSQL', 'TimescaleDB', 'Supabase', 'Kafka', 'Spark', 'Snowflake', 'CubeJS', 'Redis', 'MongoDB', 'Drizzle ORM'],
  },
  {
    name: 'Languages',
    line: ['All of it in ', 'Python', ' and ', 'TypeScript', '.'],
    items: ['Python', 'TypeScript', 'JavaScript', 'Go'],
  },
  {
    name: 'Tools',
    line: ['Built in ', 'T3 Code', ' with ', 'Claude Code', '.'],
    items: ['T3 Code', 'Claude Code', 'Codex', 'Antigravity', 'Grok Build', 'OpenCode', 'Cursor', 'Raycast'],
  },
] as const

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
  ...SKILLS.filter((group) => group.name !== 'Tools').map((group) => ({ from: `Skills, ${group.name}`, text: group.items.join(', ') })),
  { from: 'Education', text: 'Master of Computer Applications, 2015 to 2018, Odisha University of Technology and Research, Bhubaneswar.' },
]

export const CV_QUESTIONS = [
  'Have you led a team?',
  'What runs on Cloudflare?',
  'How do you handle an outage?',
  'Did you make anything faster?',
]
