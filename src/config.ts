import type {
  AnalyticsConfig,
  CommentConfig,
  GithubConfig,
  Link,
  PhotosConfig,
  PostConfig,
  ProjectConfig,
  Site,
  SkillsShowcaseConfig,
  SocialLink,
  TagsConfig,
  ExperienceConfig,
} from '~/types'

//--- Readme Page Config ---
export const SITE: Site = {
  title: 'Manoj Kumar Maharana',
  description:
    'Senior Full-Stack Engineer with 7+ years building enterprise-grade distributed systems and AI-powered solutions for Industry 4.0 clients. Expert in architecting microservices using Golang, Python, and ReactJS, with expertise in LLM integration, agentic AI systems, and RAG pipelines.',
  website: 'https://mkmah.vercel.app/',
  lang: 'en',
  base: '/',
  author: 'Manoj Kumar Maharana',
  ogImage: '/og-image.webp',
  transition: false,
}

export const HEADER_LINKS: Link[] = [
  {
    name: 'Posts',
    url: '/posts',
  },
  {
    name: 'Projects',
    url: '/projects',
  },
  // {
  //   name: 'Photos',
  //   url: '/photos',
  // },
]

export const FOOTER_LINKS: Link[] = [
  {
    name: 'Readme',
    url: '/',
  },
  {
    name: 'Posts',
    url: '/posts',
  },
  {
    name: 'Projects',
    url: '/projects',
  },
  {
    name: 'Tags',
    url: '/tags',
  },
  // {
  //   name: 'Photos',
  //   url: '/photos',
  // },
]

// get icon https://icon-sets.iconify.design/
export const SOCIAL_LINKS: SocialLink[] = [
  {
    name: 'github',
    url: 'https://github.com/mkmah',
    icon: 'icon-[ri--github-fill]',
    count: 8,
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

/**
 * SkillsShowcase 配置接口 / SkillsShowcase configuration type
 * @property {boolean} SKILLS_ENABLED  - 是否启用SkillsShowcase功能 / Whether to enable SkillsShowcase features
 * @property {Object} SKILLS_DATA - 技能展示数据 / Skills showcase data
 * @property {string} SKILLS_DATA.direction - 技能展示方向 / Skills showcase direction
 * @property {Object} SKILLS_DATA.skills - 技能展示数据 / Skills showcase data
 * @property {string} SKILLS_DATA.skills.icon - 技能图标 / Skills icon
 * @property {string} SKILLS_DATA.skills.name - 技能名称 / Skills name
 * get icon https://icon-sets.iconify.design/
 */
export const SKILLSSHOWCASE_CONFIG: SkillsShowcaseConfig = {
  SKILLS_ENABLED: true,
  SKILLS_DATA: [
    {
      direction: 'left',
      skills: [
        {
          name: 'Golang',
          icon: 'icon-[mdi--language-go]',
          url: 'https://golang.org/',
        },
        {
          name: 'Python',
          icon: 'icon-[mdi--language-python]',
          url: 'https://www.python.org/',
        },
        {
          name: 'JavaScript',
          icon: 'icon-[mdi--language-javascript]',
          url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
        },
        {
          name: 'TypeScript',
          icon: 'icon-[mdi--language-typescript]',
          url: 'https://www.typescriptlang.org/',
        },
      ],
    },
    {
      direction: 'right',
      skills: [
        {
          name: 'LangChain',
          icon: 'icon-[simple-icons--langchain]',
          url: 'https://langchain.com/',
        },
        {
          name: 'LangGraph',
          icon: 'icon-[simple-icons--langchain]',
          url: 'https://langchain-ai.github.io/langgraph/',
        },
        {
          name: 'OpenAI',
          icon: 'icon-[simple-icons--openai]',
          url: 'https://openai.com/',
        },
        {
          name: 'Anthropic',
          icon: 'icon-[simple-icons--anthropic]',
          url: 'https://anthropic.com/',
        },
        {
          name: 'Ollama',
          icon: 'icon-[simple-icons--ollama]',
          url: 'https://ollama.com/',
        },
      ],
    },
    {
      direction: 'left',
      skills: [
        {
          name: 'React',
          icon: 'icon-[mdi--react]',
          url: 'https://reactjs.org/',
        },
        {
          name: 'Vite',
          icon: 'icon-[logos--vitejs]',
          url: 'https://vitejs.dev/',
        },
        {
          name: 'Zustand',
          icon: 'icon-[mdi--cube-outline]',
          url: 'https://zustand-demo.pmnd.rs/',
        },
        {
          name: 'Tanstack Start',
          icon: 'icon-[simple-icons--tanstack]',
          url: 'https://tanstack.com/start',
        },
        {
          name: 'React Router',
          icon: 'icon-[simple-icons--reactrouter]',
          url: 'https://reactrouter.com/',
        },
        {
          name: 'Tanstack Query',
          icon: 'icon-[simple-icons--tanstack]',
          url: 'https://tanstack.com/query',
        },
      ],
    },
    {
      direction: 'right',
      skills: [
        {
          name: 'gRPC',
          icon: 'icon-[devicon--grpc]',
          url: 'https://grpc.io/',
        },
        {
          name: 'REST API',
          icon: 'icon-[mdi--api]',
          url: 'https://restfulapi.net/',
        },
        {
          name: 'GraphQL',
          icon: 'icon-[mdi--graphql]',
          url: 'https://graphql.org/',
        },
        {
          name: 'Echo',
          icon: 'icon-[mdi--hexagon-outline]',
          url: 'https://echo.labstack.com/',
        },
        {
          name: 'Django',
          icon: 'icon-[simple-icons--django]',
          url: 'https://www.djangoproject.com/',
        },
        {
          name: 'FastAPI',
          icon: 'icon-[simple-icons--fastapi]',
          url: 'https://fastapi.tiangolo.com/',
        },
      ],
    },
    {
      direction: 'left',
      skills: [
        {
          name: 'Kafka',
          icon: 'icon-[simple-icons--apachekafka]',
          url: 'https://kafka.apache.org/',
        },
        {
          name: 'Spark',
          icon: 'icon-[simple-icons--apachespark]',
          url: 'https://spark.apache.org/',
        },
        {
          name: 'CubeJS',
          icon: 'icon-[mdi--cube-outline]',
          url: 'https://cube.dev/',
        },
      ],
    },
    {
      direction: 'right',
      skills: [
        {
          name: 'Kubernetes',
          icon: 'icon-[mdi--kubernetes]',
          url: 'https://kubernetes.io/',
        },
        {
          name: 'Docker',
          icon: 'icon-[mdi--docker]',
          url: 'https://www.docker.com/',
        },
        {
          name: 'GitHub Actions',
          icon: 'icon-[simple-icons--githubactions]',
          url: 'https://github.com/features/actions',
        },
        {
          name: 'Helm',
          icon: 'icon-[simple-icons--helm]',
          url: 'https://helm.sh/',
        },
      ],
    },
    {
      direction: 'left',
      skills: [
        {
          name: 'PostgreSQL',
          icon: 'icon-[simple-icons--postgresql]',
          url: 'https://www.postgresql.org/',
        },
        {
          name: 'MongoDB',
          icon: 'icon-[simple-icons--mongodb]',
          url: 'https://www.mongodb.com/',
        },
        {
          name: 'Redis',
          icon: 'icon-[simple-icons--redis]',
          url: 'https://redis.io/',
        },
        {
          name: 'TimescaleDB',
          icon: 'icon-[simple-icons--timescale]',
          url: 'https://www.timescale.com/',
        },
        {
          name: 'ChromaDB',
          icon: 'icon-[mdi--database-outline]',
          url: 'https://www.trychroma.com/',
        },
        {
          name: 'Pinecone',
          icon: 'icon-[mdi--pine-tree]',
          url: 'https://www.pinecone.io/',
        },
      ],
    },
  ],
}

export const EXPERIENCE_CONFIG: ExperienceConfig = {
  title: 'Career',
  subtitle: 'Overall I have 7+ years of experience in software development.',
  items: [
    {
      company: 'Quartic.ai',
      location: 'Bengaluru, Karnataka, India',
      role: 'Software Development Engineer III',
      startDate: 'April 2024',
      endDate: 'Present',
      description: [
        'Lead cross-functional team of 6 engineers establishing technical roadmaps for cloud-native platform serving 5+ Industry 4.0 clients',
        'Architected production-grade agentic AI system using LangGraph and Claude API, automating industrial data analysis and reducing manual analysis time by 70%',
        'Built RAG-powered knowledge retrieval using LangChain, Pydantic validation, and Pinecone vector database, enabling natural language queries across 100K+ documents with 85% accuracy',
      ],
    },
    {
      company: 'Quartic.ai',
      location: 'Bengaluru, Karnataka, India',
      role: 'Software Development Engineer II',
      startDate: 'April 2022',
      endDate: 'March 2024',
      description: [
        'Architected edge-to-cloud data pipeline streaming 10K+ factory sensors to Kafka with offline buffering and active-passive failover for air-gapped networks, processing 864M+ points daily via Spark to populate TimescaleDB with 99.9% reliability',
        'Built CubeJS semantic layer integrating Snowflake and PostgreSQL, enabling unified analytics across 50+ production datasets covering batches, recipes, materials, and live telemetry for 15+ industrial clients',
      ],
    },
    {
      company: 'Quartic.ai',
      location: 'Bengaluru, Karnataka, India',
      role: 'Software Development Engineer I',
      startDate: 'September 2019',
      endDate: 'March 2022',
      description: [
        'Developed full-stack features using ReactJS, Redux, Python, and Golang, reducing page load times by 45% through code splitting and backend optimization',
        'Containerized 10+ legacy applications using Docker and Kubernetes, enabling consistent deployments across environments',
      ],
    },
    {
      company: 'Quartic.ai',
      location: 'Bengaluru, Karnataka, India',
      role: 'Frontend Developer',
      startDate: 'July 2018',
      endDate: 'August 2019',
      description: [
        'Built responsive web applications using ReactJS and Redux serving 5000+ daily active users with 99.5% uptime',
        'Improved First Contentful Paint by 40% through performance optimization techniques increasing user engagement by 25%',
      ],
    },
  ],
}

/**
 * GitHub配置 / GitHub configuration
 *
 * @property {boolean} ENABLED - 是否启用GitHub功能 / Whether to enable GitHub features
 * @property {string} GITHUB_USERNAME - GITHUB用户名 / GitHub username
 * @property {boolean} TOOLTIP_ENABLED - 是否开启Tooltip功能 / Whether to enable Github Tooltip features
 */

export const GITHUB_CONFIG: GithubConfig = {
  ENABLED: true,
  GITHUB_USERNAME: 'mkmah',
  TOOLTIP_ENABLED: true,
}

//--- Posts Page Config ---
export const POSTS_CONFIG: PostConfig = {
  title: 'Posts',
  description: 'Posts by Manoj Kumar Maharana',
  introduce: 'Tech articles and tutorials.',
  author: 'Manoj Kumar Maharana',
  homePageConfig: {
    size: 5,
    type: 'compact',
  },
  postPageConfig: {
    size: 10,
    type: 'image',
    coverLayout: 'right',
  },
  tagsPageConfig: {
    size: 10,
    type: 'time-line',
  },
  ogImageUseCover: false,
  postType: 'metaOnly',
  imageDarkenInDark: true,
  readMoreText: 'Read more',
  prevPageText: 'Previous',
  nextPageText: 'Next',
  tocText: 'On this page',
  backToPostsText: 'Back to Posts',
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
  introduce: 'All the tags for posts are here, you can click to filter them.',
}

export const PROJECTS_CONFIG: ProjectConfig = {
  title: 'Projects',
  description: 'The examples of my projects.',
  introduce: 'The examples of my projects.',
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
