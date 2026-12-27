import type { AnalyticsConfig, CommentConfig, PhotosConfig, PostConfig, Site, SocialLink, TagsConfig } from '~/types'

//--- Readme Page Config ---
export const SITE: Site = {
  title: 'Manoj Kumar Maharana',
  description:
    'Senior AI engineer in Bengaluru. I build AI agents end to end, including retrieval, backend and interface, on Cloudflare and AWS.',
  website: 'https://mkmah.vercel.app/',
  lang: 'en',
  base: '/',
  author: 'Manoj Kumar Maharana',
  ogImage: '/og-image.webp',
  transition: false,
}

// get icon https://icon-sets.iconify.design/
export const SOCIAL_LINKS: SocialLink[] = [
  {
    name: 'github',
    url: 'https://github.com/mkmah',
    icon: 'icon-[ri--github-fill]',
  },
  {
    name: 'TanStack Source',
    url: 'https://source.tanstack.com/@mkmah',
    icon: 'icon-[simple-icons--tanstack]',
  },
  {
    name: 'linkedin',
    url: 'https://linkedin.com/in/mkmah',
    icon: 'icon-[ri--linkedin-fill]',
  },
  {
    name: 'twitter',
    url: 'https://twitter.com/mkmahx',
    icon: 'icon-[ri--twitter-x-fill]',
  },
  {
    name: 'email',
    url: 'mailto:mah.manojk@gmail.com',
    icon: 'icon-[ri--mail-fill]',
  },
]

//--- Posts Page Config ---
export const POSTS_CONFIG: PostConfig = {
  title: 'Blog',
  description: 'Posts by Manoj Kumar Maharana',
  introduce: 'Notes from building AI agents and the products around them.',
  author: 'Manoj Kumar Maharana',
  pageSize: 11,
  ogImageUseCover: false,
  postType: 'metaOnly',
  imageDarkenInDark: true,
  prevPageText: 'Previous',
  nextPageText: 'Next',
  tocText: 'On this page',
  backToPostsText: 'All posts',
  nextPostText: 'Next Post',
  prevPostText: 'Previous Post',
  recommendText: 'REC',
  wordCountView: true,
}

export const COMMENT_CONFIG: CommentConfig = {
  enabled: true,
  system: 'gitalk',
  gitalk: {
    clientID: import.meta.env.PUBLIC_GITHUB_CLIENT_ID,
    clientSecret: import.meta.env.PUBLIC_GITHUB_CLIENT_SECRET,
    repo: 'gitalk-comment',
    owner: 'mkmah',
    admin: ['mkmah'],
    language: 'en-US',
    perPage: 5,
    pagerDirection: 'last',
    createIssueManually: false,
    distractionFreeMode: false,
    enableHotKey: true,
  },
}

export const TAGS_CONFIG: TagsConfig = {
  title: 'Tags',
  description: 'All tags of Posts',
  introduce: 'Everything I write about, by topic.',
}

export const PHOTOS_CONFIG: PhotosConfig = {
  title: 'Photos',
  description: 'Here I will record some photos taken in daily life.',
  introduce: 'Here I will record some photos taken in daily life.',
}

export const ANALYTICS_CONFIG: AnalyticsConfig = {
  vercount: {
    enabled: true,
  },
  umami: {
    enabled: false,
    websiteId: 'Your websiteId in umami',
    serverUrl: 'https://cloud.umami.is/script.js',
  },
}
