import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildRedirectHtml,
  LEGACY_REDIRECTS,
  resolveRedirectFilePath,
  resolveTargetHtmlPath
} from './shared/seo/legacy-redirects'

const baseUrl = 'https://lionad.art'

/**
 * 静态部署靠 crawlLinks 发现页面，而 external 文章刻意不进 sidebar 与列表页，
 * 没有任何入链会导致其 HTML 不被预渲染。构建期扫描 external-posts 生成种子路由，
 * 新增文章无需再手动登记。
 */
function listExternalPostRoutes(): string[] {
  const rootDir = fileURLToPath(new URL('./external-posts', import.meta.url))
  if (!existsSync(rootDir)) return []

  const routes: string[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      // 跳过 .work 等点开头的工作目录
      if (entry.name.startsWith('.')) continue
      const fullPath = join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(fullPath)
      }
      else if (entry.name.endsWith('.md')) {
        const slug = relative(rootDir, fullPath).replace(/\\/g, '/').replace(/\.md$/, '')
        routes.push(`/external/${slug}/`)
      }
    }
  }
  walk(rootDir)
  return routes
}

// https://nuxt.com/docs/api/configuration/nuxt-config
// @ts-expect-error vue-tsc 的 vue-router/volar/sfc-route-blocks 插件加载失败导致 DefineNuxtConfig 类型暂时不可用
export default defineNuxtConfig({

  modules: [
    'nuxt-gtag',
    'nuxt-content-git',
    '@nuxt/image',
    '@nuxt/ui',
    '@lionad/nuxt-excalidraw',
    '@nuxt/content',
    '@nuxtjs/fontaine',
    '@nuxtjs/sitemap',
    '@nuxtjs/mdc',
    'nuxt-feedme',
    'nuxt-llms',
    '@nuxtjs/robots',
    // ! cant fetch twimoji error, so disable for a while
    // 'nuxt-og-image'
    '@nuxt-dev/medium-zoom'
  ],

  ssr: true,

  devtools: {
    enabled: false
  },

  app: {
    head: {
      meta: [
        { property: 'og:image', content: `${baseUrl}/images/cover-placeholder.png` },
        { property: 'twitter:image', content: `${baseUrl}/images/cover-placeholder.png` },
        { property: 'twitter:card', content: 'summary_large_image' }
      ]
    }
  },
  css: ['~/assets/css/main.css'],

  vue: {
    compilerOptions: {
      isCustomElement: tag => ['Name'].includes(tag)
    }
  },

  site: {
    url: baseUrl,
    trailingSlash: true
  },

  /**
   * Color Mode - 避免 hydration mismatch
   * 强制使用 light 模式作为 SSR 默认值，客户端再检测偏好
   */
  colorMode: {
    classSuffix: '',
    storageKey: 'nuxt-color-mode'
  },

  content: {
    build: {
      markdown: {
        toc: {
          depth: 3,
          searchDepth: 3
        },
        highlight: {
          theme: {
            default: 'github-light',
            dark: 'github-dark'
          },
          langs: [
            'bash',
            'cpp',
            'css',
            'glsl',
            'html',
            'less',
            'stylus',
            'js',
            'powershell',
            'scss',
            'shell',
            'ts',
            'vue',
            'makefile',
            'mermaid',
            'csharp',
            'java',
            'nginx',
            'python',
            'go',
            'rust'
          ]
        },
        rehypePlugins: {
          'rehype-mathjax': {
            src: 'rehype-mathjax',
            options: {
              tex: {
                inlineMath: [['$', '$'], ['\\(', '\\)']],
                displayMath: [['$$', '$$'], ['\\[', '\\]']]
              }
            }
          }
        }
      }
    }
  },

  /**
   * Nuxt UI - 使用本地字体，避免 bunny.net 网络请求失败
   */
  ui: {
    fonts: false
  },

  runtimeConfig: {
    previewDirs: process.env.NUXT_PREVIEW_DIRS || '/Users/lionad/Github/Run/claw-code/docs/.report',
    public: {
      siteUrl: baseUrl,
      defaultCover: `${baseUrl}/images/cover-placeholder.png`
    }
  },

  // Nuxt Content v3 配置
  // - 集合定义在 content.config.ts
  // - Markdown/高亮配置在 content.build.markdown 下

  routeRules: {
    '/api/search.json': {
      prerender: true
    },
    '/feed.atom': {
      headers: { 'X-Robots-Tag': 'noindex' }
    },
    '/feed.json': {
      headers: { 'X-Robots-Tag': 'noindex' }
    },
    '/feed.xml': {
      headers: { 'X-Robots-Tag': 'noindex' }
    }
  },

  experimental: {
    payloadExtraction: true
  },

  compatibilityDate: '2024-11-21',
  nitro: {
    prerender: {
      crawlLinks: true,
      failOnError: false,
      routes: [
        '/',
        '/flows/',
        '/articles/',
        '/en/articles/',
        '/tools/',
        '/music/',
        '/books/',
        '/links/',
        '/sitemap.xml',
        ...listExternalPostRoutes()
      ]
    }
  },

  vite: {
    optimizeDeps: {
      include: ['@excalidraw/excalidraw', 'react', 'react-dom/client']
    },
    build: {
      commonjsOptions: {
        transformMixedEsModules: true
      }
    },
    server: {
      allowedHosts: ['host.docker.internal', 'localhost', '.localhost']
    }
  },

  typescript: {
    strict: false
  },

  hooks: {
    'components:extend': (components) => {
      const globals = components.filter(c =>
        [
          'Commend',
          'Compare',
          'ReadBase64',
          'LLink',
          'Spark',
          'UButton',
          'UIcon',
          'AspectRatio',
          'Mermaid',
          'Excalidraw',
          'UserPersona'
        ].includes(c.pascalName)
      )

      globals.forEach(c => (c.global = true))
    },
    'nitro:init'(nitro) {
      nitro.hooks.hook('prerender:done', () => {
        const publicDir = nitro.options.output.publicDir
        const missing: string[] = []
        for (const [fromPath, targetPath] of Object.entries(LEGACY_REDIRECTS)) {
          const targetFile = join(publicDir, resolveTargetHtmlPath(targetPath))
          if (!existsSync(targetFile)) {
            missing.push(`${fromPath} -> ${targetPath}`)
            continue
          }
          const outFile = join(publicDir, resolveRedirectFilePath(fromPath))
          mkdirSync(dirname(outFile), { recursive: true })
          writeFileSync(outFile, buildRedirectHtml(targetPath, baseUrl), 'utf8')
        }
        if (missing.length > 0) {
          throw new Error(`Legacy redirect targets missing from prerender output:\n${missing.join('\n')}`)
        }

        const sitemapPath = join(publicDir, 'sitemap.xml')
        if (existsSync(sitemapPath)) {
          const sitemapXml = readFileSync(sitemapPath, 'utf8')
          const missingSitemap: string[] = []
          for (const match of sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)) {
            const loc = match[1]
            if (!loc) continue
            const pathname = new URL(loc).pathname
            const targetFile = join(publicDir, resolveTargetHtmlPath(pathname))
            if (!existsSync(targetFile)) {
              missingSitemap.push(loc)
            }
          }
          if (missingSitemap.length > 0) {
            throw new Error(`Sitemap entries missing from prerender output:\n${missingSitemap.join('\n')}`)
          }
        }
      })
    }
  },

  /**
   * Feeds Setting
   * @see https://github.com/helltraitor/nuxt-feedme
   */
  feedme: {
    defaults: {
      // 禁用默认配置，使用自定义配置
      common: false,
      routes: false,
      mapping: false,
      mappingTemplates: false
    },
    feeds: {
      common: {
        revisit: '8h',
        fixDateFields: true,
        feed: {
          id: baseUrl,
          title: '仿生狮子',
          link: baseUrl,
          description: 'Lionad 的博客，关于前端、科学、Flow 与笔记',
          author: { email: '1806234223@qq.com', name: 'lionad' },
          copyright: 'CC BY-NC-SA 4.0'
        },
        collections: ['flows', 'articles', 'external'],
        mapping: [
          ['link', 'path'],
          ['date', 'modified'],
          ['date', 'created'],
          ['title', 'title'],
          ['description', 'description']
        ]
        // replace 配置暂时禁用 - 需要正确处理正则序列化
        // replace: [
        //   ['/^(?=\\/)/', baseUrl],
        // ],
      },
      routes: {
        '/feed.atom': { type: 'atom1' },
        '/feed.xml': { type: 'rss2' },
        '/feed.json': { type: 'json1' }
      }
    }
  },

  gtag: {
    // 仅在正式域名初始化 GA4，避免本地 dev/preview 污染统计数据
    initMode: 'manual',
    // cspell:disable-next-line
    id: 'G-P6HBJNW6QT'
  },

  /**
   * Nuxt Icon - 客户端打包配置
   * 避免静态托管时 API 路由 404 导致 hydration 失败
   */
  icon: {
    clientBundle: {
      // 显式指定 UColorModeButton 使用的图标
      icons: [
        'heroicons:sun-20-solid',
        'heroicons:moon-20-solid'
      ]
    }
  },

  /**
   * LLMs.txt - 为 LLM 生成友好的文档索引
   * @see https://github.com/nuxt-content/nuxt-llms
   */
  llms: {
    domain: 'https://lionad.art',
    title: '仿生狮子的博客',
    description: 'Lionad 的博客，关于前端工程、科学哲学、Flow 与知识管理',
    /**
     * 关闭 llms.txt 链接到 /raw/*.md 的重写，让索引指向渲染后的 HTML 页面。
     * 每个页面同时提供同名 .md 路由与 Accept 内容协商，AI 智能体仍可读取 Markdown。
     */
    contentRawMarkdown: {
      rewriteLLMSTxt: false
    },
    full: {
      title: '博客完整内容',
      description: '包含所有文章、流程笔记与知识地图的完整内容'
    },
    sections: [
      {
        title: '文章',
        description: '技术博客文章与随笔',
        links: [
          { title: '全部文章', description: '所有博客文章列表', href: '/articles/' }
        ]
      },
      {
        title: 'Flow',
        description: '流程笔记与方法论',
        links: [
          { title: 'Flows', description: '所有流程笔记', href: '/flows/' }
        ]
      },
      {
        title: '知识地图',
        description: '结构化知识笔记',
        links: [
          { title: '知识地图', description: '知识地图总览', href: '/maps/' }
        ]
      },
      {
        title: '工具',
        description: '开发工具与配置分享',
        links: [
          { title: '工具箱', description: '常用工具与配置', href: '/tools/' }
        ]
      },
      {
        title: '源码分析',
        description: '开源项目源码阅读笔记',
        links: [
          { title: '源码阅读', description: '源码分析笔记', href: '/source-code/' }
        ]
      }
    ],
    notes: [
      '本博客内容使用 CC BY-NC-SA 4.0 协议授权',
      'Nuxt Content 自动集成，所有 Markdown 内容均包含在 llms-full.txt 中'
    ]
  },

  mediumZoom: {
    // custom options
    selector: '#__nuxt :not(a) > img, [data-zoomable]',
    margin: 24,
    scrollOffset: 10
  },

  /**
   * Robots.txt
   * @see https://nuxtseo.com/robots/getting-started/how-it-works
   */
  robots: {
    groups: [
      {
        comment: [
          '面向所有爬虫（包括 AI 智能体）的规则',
          '允许搜索索引与 AI 输入（RAG、grounding、生成式搜索），禁止用于模型训练'
        ],
        userAgent: ['*'],
        allow: ['/'],
        disallow: [
          '/api/_content',
          '/__sitemap',
          '/preview',
          '/raw'
        ],
        contentSignal: ['search=yes', 'ai-input=yes', 'ai-train=no']
      }
    ],
    sitemap: `${baseUrl}/sitemap.xml`
  },

  /**
   * Sitemap Configuration
   * @see https://nuxtseo.com/sitemap/getting-started/how-it-works
   */
  sitemap: {
    // 从 Nuxt Content 集合动态拉取核心内容页
    sources: [
      '/api/__sitemap__/urls'
    ],
    exclude: [
      '/_dir',
      '/_/**',
      '/en/_dir',
      '/**/_dir',
      '/**/_.*',
      '/api/**',
      '/__sitemap/**',
      '/preview/**',
      '/raw/**',
      '/maps/**',
      '/todo/**',
      '/_books/**',
      '/_paint/**'
    ]
  }
})
