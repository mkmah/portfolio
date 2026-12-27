import type { RemarkPlugin } from '@astrojs/markdown-remark'
import readingTime from 'reading-time'
import { toString } from 'mdast-util-to-string'

const remarkReadingTime: RemarkPlugin = () => (tree, file) => {
  const frontmatter = file.data.astro!.frontmatter!
  if (frontmatter.minutesRead !== undefined) return

  const stats = readingTime(toString(tree))
  frontmatter.minutesRead = Math.max(1, Math.round(stats.minutes))
  frontmatter.wordCount = stats.words
}

export default remarkReadingTime
