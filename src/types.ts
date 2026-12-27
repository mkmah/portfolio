export type Site = {
  title: string
  base: string
  description: string
  lang: string
  author: string
  website: string
  ogImage: string
  transition: boolean
}

export type CoverLayout = 'left' | 'right'

export type PostType = 'metaOnly' | 'coverSplit' | 'coverTop'

export interface PostConfig {
  title: string
  description: string
  introduce: string
  author: string
  pageSize: number
  postType: PostType
  ogImageUseCover: boolean
  imageDarkenInDark: boolean
  prevPageText: string
  nextPageText: string
  tocText: string
  backToPostsText: string
  nextPostText: string
  prevPostText: string
  recommendText: string
  wordCountView: boolean
}

export interface TagsConfig {
  title: string
  description: string
  introduce: string
}

export type SocialLink = {
  name: string
  url: string
  icon: string
}

export interface GitalkConfig {
  clientID: string
  clientSecret: string
  repo: string
  owner: string
  admin: string[]
  language?: string
  perPage?: number
  pagerDirection?: 'last' | 'first'
  createIssueManually?: boolean
  distractionFreeMode?: boolean
  enableHotKey?: boolean
}

export interface AnalyticsConfig {
  vercount?: {
    enabled: boolean
  }
}

export interface CommentConfig {
  enabled: boolean
  system: 'gitalk' | 'none'
  gitalk?: GitalkConfig
}
