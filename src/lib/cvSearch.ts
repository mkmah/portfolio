import { CV_LINES } from '~/data/profile'

/** BM25 over the lines of the CV. It runs in the browser and can only quote what is written there. */

const STOP_WORDS = new Set(
  'a an and the of to in on for with is are was were do does did has have had he his him you your i my me it its what which how who when where can could would any that this from by at as be been about use used know work worked experience ever tell than more make made anything'.split(
    ' '
  )
)

/** Words people ask with, mapped to words the CV uses. */
const SYNONYMS: Record<string, string> = {
  lead: 'led team',
  leader: 'led team',
  leadership: 'led team roadmap',
  manage: 'led team',
  managed: 'led team',
  offline: 'outages',
  outage: 'outages',
  down: 'outages fails',
  reliability: 'outages standby',
  degree: 'master university',
  study: 'master university',
  college: 'university',
  education: 'master university',
  aws: 'ecs bedrock',
  llm: 'claude gpt models',
  performance: 'load paint',
  fast: 'load paint',
  speed: 'load paint',
  faster: 'load paint',
  vector: 'vectorize retrieval',
  search: 'retrieval',
  rag: 'retrieval vectorize',
  scale: 'million sensors',
  database: 'postgresql d1',
  security: 'inbound outbound',
  k8s: 'kubernetes',
  devops: 'docker kubernetes',
}

const SYNONYM_WEIGHT = 0.8
const K1 = 1.2
const B = 0.75
/** Below this the best match is a coincidence, so there is no answer. */
const MIN_SCORE = 1.1

const stem = (word: string) => word.replace(/(ings?|ers?|ed|es|s)$/, (end) => (word.length - end.length > 2 ? '' : end))
const words = (text: string) => (text.toLowerCase().match(/[a-z0-9]+(?:\.[a-z0-9]+)*/g) ?? []).filter((word) => !STOP_WORDS.has(word))

const documents = CV_LINES.map((line) => words(`${line.from} ${line.text}`).map(stem))
const averageLength = documents.reduce((sum, doc) => sum + doc.length, 0) / documents.length

function queryTerms(question: string) {
  const terms = new Map<string, number>()
  for (const word of words(question)) {
    terms.set(stem(word), 1)
    for (const synonym of SYNONYMS[word]?.split(' ') ?? []) {
      const term = stem(synonym)
      terms.set(term, Math.max(terms.get(term) ?? 0, SYNONYM_WEIGHT))
    }
  }
  return terms
}

export interface Match {
  line: number
  /** 1 for the best match, less for the rest. */
  strength: number
}

export function searchCv(question: string, limit = 2): Match[] {
  const terms = queryTerms(question)
  const scores = documents.map((doc) => {
    let score = 0
    for (const [term, weight] of terms) {
      const count = doc.filter((word) => word === term).length
      if (!count) continue
      const containing = documents.filter((other) => other.includes(term)).length
      const rarity = Math.log(1 + (documents.length - containing + 0.5) / (containing + 0.5))
      score += (weight * rarity * count * (K1 + 1)) / (count + K1 * (1 - B + (B * doc.length) / averageLength))
    }
    return score
  })
  const best = Math.max(...scores)
  if (best < MIN_SCORE) return []
  return scores
    .map((score, line) => ({ line, strength: score / best }))
    .filter((match) => match.strength > 0.5)
    .sort((a, b) => b.strength - a.strength)
    .slice(0, limit)
}
