import icons from '@iconify/json/json/logos.json'
import phosphor from '@iconify/json/json/ph.json'
import simple from '@iconify/json/json/simple-icons.json'
import { getIconData, iconToHTML, iconToSVG, replaceIDs } from '@iconify/utils'
import type { IconifyJSON } from '@iconify/types'
import brand from './brand.json'
import type { SKILLS } from './profile'

export type Skill = (typeof SKILLS)[number]['items'][number]

const SETS: Record<string, IconifyJSON> = { logos: icons, simple, ph: phosphor, brand }

/**
 * `brand` holds current marks the icon sets lack, taken from each project's own site or repository.
 * Coloured logos come from `logos`. One-colour logos take a brand colour, or the text colour when the brand is black.
 */
const LOGOS: Record<Skill, [icon: string, color?: string]> = {
  'AI agents': ['ph:robot-fill'],
  'RAG': ['ph:books-fill'],
  'LangChain': ['simple:langchain'],
  'PydanticAI': ['logos:pydantic-icon'],
  'LangGraph': ['simple:langgraph'],
  'TanStack AI': ['simple:tanstack'],
  'Amazon Bedrock': ['logos:aws-bedrock'],
  'Anthropic': ['simple:anthropic'],
  'OpenAI': ['simple:openai'],
  'Workers': ['brand:cloudflare-workers', '#f38020'],
  'AI Search': ['brand:cloudflare-ai-search', '#f38020'],
  'Vectorize': ['brand:cloudflare-vectorize', '#f38020'],
  'Workflows': ['ph:flow-arrow-bold', '#f38020'],
  'D1': ['brand:cloudflare-d1', '#f38020'],
  'KV': ['brand:cloudflare-kv', '#f38020'],
  'R2': ['brand:cloudflare-r2', '#f38020'],
  'FastAPI': ['brand:fastapi', '#009688'],
  'Django': ['simple:django', '#2ba977'],
  'GraphQL': ['logos:graphql'],
  'gRPC': ['ph:arrows-left-right-bold', '#2fb3bd'],
  'AWS ECS': ['logos:aws-ecs'],
  'Docker': ['brand:docker'],
  'Kubernetes': ['logos:kubernetes'],
  'Helm': ['simple:helm'],
  'React': ['logos:react'],
  'Next.js': ['simple:nextdotjs'],
  'TanStack Start': ['simple:tanstack'],
  'Tailwind CSS': ['simple:tailwindcss', '#38bdf8'],
  'shadcn/ui': ['simple:shadcnui'],
  'PostgreSQL': ['logos:postgresql'],
  'TimescaleDB': ['brand:tiger'],
  'Supabase': ['logos:supabase-icon'],
  'Kafka': ['simple:apachekafka'],
  'Spark': ['simple:apachespark', '#e25a1c'],
  'Snowflake': ['logos:snowflake-icon'],
  'CubeJS': ['brand:cube'],
  'Redis': ['simple:redis', '#ff4438'],
  'MongoDB': ['logos:mongodb-icon'],
  'Drizzle ORM': ['simple:drizzle'],
  'Python': ['logos:python'],
  'TypeScript': ['logos:typescript-icon'],
  'JavaScript': ['logos:javascript'],
  'Go': ['logos:go'],
  'T3 Code': ['brand:t3-code'],
  'Claude Code': ['logos:claude-code'],
  'Codex': ['brand:codex'],
  'Antigravity': ['logos:antigravity'],
  'Grok Build': ['brand:grok'],
  'OpenCode': ['simple:opencode'],
  'Cursor': ['simple:cursor'],
  'Raycast': ['simple:raycast', '#ff6363'],
}

export const logoOf = (skill: Skill) => iconOf(...LOGOS[skill])

/** The icon as inline SVG, one line of text tall. */
export function iconOf(icon: string, color?: string) {
  const [set, name] = icon.split(':')
  const data = getIconData(SETS[set], name)
  if (!data) throw new Error(`There is no logo called ${icon}`)
  const { attributes, body } = iconToSVG(data, { height: '1em' })
  return iconToHTML(replaceIDs(body), { ...attributes, 'aria-hidden': 'true', ...(color && { style: `color:${color}` }) })
}
