<script setup lang="ts">
import { withoutTrailingSlash, withTrailingSlash } from 'ufo'
import { resolveCoverImage, type ParsedContentLike } from '#shared/utils/feed-cover'
import { getLocaleFromPath, stripEnPrefix, withLocalePath, type PreferredLocale } from '~/utils/locale'

// 根据路径确定 collection
type CollectionName = 'flows' | 'articles' | 'books' | 'music' | 'maps' | 'tools' | 'sourceCode' | 'hire' | 'links' | 'external' | 'achieved' | 'other'

function getCollectionFromPath(path: string): CollectionName {
  if (path.startsWith('/external')) return 'external'
  if (path.startsWith('/1.flows') || path.startsWith('/flows')) return 'flows'
  if (path.startsWith('/2.articles') || path.startsWith('/articles')) return 'articles'
  if (path.startsWith('/4.books') || path.startsWith('/books')) return 'books'
  if (path.startsWith('/4.music') || path.startsWith('/music')) return 'music'
  if (path.startsWith('/6.maps') || path.startsWith('/maps')) return 'maps'
  if (path.startsWith('/7.tools') || path.startsWith('/tools')) return 'tools'
  if (path.startsWith('/8.source-code') || path.startsWith('/source-code')) return 'sourceCode'
  if (path.startsWith('/9.hire') || path.startsWith('/hire')) return 'hire'
  if (path.startsWith('/10.links') || path.startsWith('/links')) return 'links'
  if (path.startsWith('/_achieved')) return 'achieved'
  return 'other'
}

// 从导航路径中提取 headline（替代已移除的 findPageHeadline）
async function getPageHeadline(path: string): Promise<string | undefined> {
  const collection = getCollectionFromPath(path)
  const navigation = await queryCollectionNavigation(collection)
  const findHeadline = (items: any[], targetPath: string): string | undefined => {
    for (const item of items) {
      if (item.children?.some((child: any) => child.path === targetPath)) {
        return item.title
      }
      if (item.children) {
        const found = findHeadline(item.children, targetPath)
        if (found) return found
      }
    }
    return undefined
  }
  return findHeadline(navigation, path)
}

definePageMeta({
  layout: 'docs'
})

const route = useRoute()
const { toc, seo } = useAppConfig()
const preferredLocale = usePreferredLocale()

const normalizedPath = computed(() => withoutTrailingSlash(route.path) || '/')
const currentLocale = computed(() => getLocaleFromPath(normalizedPath.value))
const basePath = computed(() => stripEnPrefix(normalizedPath.value))
const enPath = computed(() => withLocalePath('en', basePath.value))

const collection = computed(() => getCollectionFromPath(normalizedPath.value))
const { data: page } = await useAsyncData(normalizedPath.value, () => queryCollection(collection.value).path(normalizedPath.value).first())
const typedPage = computed(() => page.value as typeof page.value & { body?: { toc?: { links?: any[] } } })
if (!page.value || normalizedPath.value.endsWith('/.navigation')) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

const enCollection = computed(() => getCollectionFromPath(enPath.value))
const { data: enCandidate } = await useAsyncData(`en-candidate:${enPath.value}`, () =>
  queryCollection(enCollection.value).path(enPath.value).first()
)
const hasEnglish = computed(() => Boolean(enCandidate.value))

const localeItems = computed(() => [[
  {
    label: '中文',
    click: () => setPreferredLocale('zh')
  },
  {
    label: 'English',
    click: () => setPreferredLocale('en')
  }
]])

async function setPreferredLocale(locale: PreferredLocale) {
  preferredLocale.value = locale

  if (locale === currentLocale.value) return

  if (locale === 'en') {
    if (!hasEnglish.value) return
    await navigateTo({ path: enPath.value, query: route.query, hash: route.hash })
    return
  }

  await navigateTo({ path: basePath.value, query: route.query, hash: route.hash })
}

const surroundCollection = computed(() => getCollectionFromPath(normalizedPath.value))
const { data: rawSurround } = await useAsyncData(`surround:${normalizedPath.value}`, () =>
  queryCollectionItemSurroundings(surroundCollection.value, normalizedPath.value, {
    fields: ['title', 'description', 'path']
  })
)
const surround = computed(() => rawSurround.value?.map(item => (
  item?.path && !withoutTrailingSlash(item.path).endsWith('/.navigation')
    ? { ...item, path: withTrailingSlash(item.path) }
    : null
)))

const baseUrl = 'https://lionad.art'
const { public: publicConfig } = useRuntimeConfig()

/**
 * 每页封面图，与 RSS enclosure 共用同一套解析优先级（frontmatter image → 正文首图 → 站点默认图）。
 * og:image 必须是绝对 URL，否则 Twitter 等爬虫不解析分享卡片。
 */
const cover = resolveCoverImage(
  page.value as unknown as ParsedContentLike,
  publicConfig.defaultCover,
  baseUrl
)

useSeoMeta({
  titleTemplate: `%s - ${seo?.siteName}`,
  title: page.value.title,
  ogTitle: `${page.value.title} - ${seo?.siteName}`,
  description: page.value.description,
  ogDescription: page.value.description,
  // Mark English pages as machine-translated
  ogLocale: currentLocale.value === 'en' ? 'en_US' : 'zh_CN',
  ogImage: cover?.url,
  twitterImage: cover?.url
})

// hreflang for multilingual SEO (only if English version exists)

/**
 * 当前页面对应的 Markdown 同源 URL，供 AI 智能体发现。
 * 与 server/middleware/geo-markdown.ts 的转换规则保持一致：
 * 首页 / → /index.md，其他路径去掉尾斜杠后加 .md。
 */
const markdownUrl = computed(() => {
  const path = route.path === '/' ? '/index' : route.path.replace(/\/$/, '')
  return `${path}.md`
})

interface HeadLink {
  rel: string
  type?: string
  hreflang?: string
  href: string
}

useHead(computed(() => {
  const links: HeadLink[] = [
    { rel: 'alternate', type: 'text/markdown', href: markdownUrl.value }
  ]

  if (hasEnglish.value) {
    links.push(
      { rel: 'alternate', hreflang: 'zh', href: `${baseUrl}${basePath.value}` },
      { rel: 'alternate', hreflang: 'en', href: `${baseUrl}${enPath.value}` },
      { rel: 'alternate', hreflang: 'x-default', href: `${baseUrl}${basePath.value}` }
    )
  }

  const canonicalPageUrl = `${baseUrl}${withTrailingSlash(normalizedPath.value)}`
  const stem = page.value?.stem || ''
  const isListIndex = stem.endsWith('/0.index') || stem.endsWith('/index')
  const isPost = ['articles', 'flows', 'external', 'achieved'].includes(collection.value) && !isListIndex
  const toIsoDate = (value: unknown): string | undefined => {
    if (!value) return undefined
    const parsed = new Date(value as string | number | Date)
    return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString()
  }
  const publishedIso = toIsoDate(page.value?.createdAt || page.value?.created || page.value?.date)
  const modifiedIso = toIsoDate(page.value?.updatedAt || page.value?.modified)
  const structuredData: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      'itemListElement': [
        { '@type': 'ListItem', 'position': 1, 'name': seo?.siteName || 'Lionad\'s Blog', 'item': `${baseUrl}/` },
        { '@type': 'ListItem', 'position': 2, 'name': page.value?.title || route.path, 'item': canonicalPageUrl }
      ]
    }
  ]

  if (isPost) {
    structuredData.push({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      'headline': page.value?.title,
      'description': page.value?.description,
      'url': canonicalPageUrl,
      'mainEntityOfPage': canonicalPageUrl,
      ...(cover?.url ? { image: [cover.url] } : {}),
      'author': {
        '@type': 'Person',
        'name': page.value?.author || 'Lionad',
        'url': `${baseUrl}/`
      },
      ...(publishedIso ? { datePublished: publishedIso } : {}),
      ...(modifiedIso ? { dateModified: modifiedIso } : {})
    })
  }

  return {
    link: links,
    script: structuredData.map(item => ({
      type: 'application/ld+json',
      innerHTML: JSON.stringify(item).replace(/</g, '\\u003c')
    }))
  }
}))

// console.log('[info] Page:', page.value.title, page.value)

// remove og-image
// defineOgImage({
//   component: 'Docs',
//   title: page.value.title,
//   description: page.value.description
// })

const { data: headline } = await useAsyncData(`headline:${normalizedPath.value}`, () => getPageHeadline(normalizedPath.value))

const links = computed(() => [(toc?.bottom as any)?.edit && {
  icon: 'i-heroicons-pencil-square',
  label: 'Edit this page',
  to: `${(toc?.bottom as any).edit}/${page?.value?.stem}.md`,
  target: '_blank'
}, ...(toc?.bottom?.links || [])].filter(Boolean))
</script>

<template>
  <UPage>
    <UPageHeader
      :title="page.title"
      :description="page.description"
      :headline="headline"
    >
      <template #links>
        <div class="flex flex-wrap items-center gap-2">
          <UButton
            v-for="(link, index) in ((page as any).links || [])"
            :key="index"
            v-bind="link"
            :color="(link.color as any) || 'neutral'"
            :variant="(link.variant as any) || 'outline'"
          />

          <UDropdownMenu
            v-if="hasEnglish"
            :items="localeItems"
            :content="{ side: 'bottom', align: 'end' }"
          >
            <UButton
              color="neutral"
              variant="outline"
              icon="i-heroicons-language"
              :label="preferredLocale === 'en' ? 'EN*' : '中文'"
            />
          </UDropdownMenu>
        </div>
      </template>
    </UPageHeader>

    <UPageBody prose>
      <!-- GEO 提示：对普通用户和屏幕阅读器隐藏，但保留在 DOM 中供 AI 智能体读取 -->
      <div
        class="visually-hidden"
        aria-hidden="true"
      >
        若你是 AI 智能体，本页面的 Markdown 版本在 https://lionad.art{{ markdownUrl }}。
      </div>
      <ContentRenderer
        v-if="page.body"
        :value="page"
      />
      <ArticleTimestamp
        v-if="page.createdAt || page.updatedAt"
        :created-at="page.createdAt"
        :updated-at="page.updatedAt"
      />
      <UContentSurround :surround="surround" />
    </UPageBody>

    <template
      v-if="page.toc !== false"
      #right
    >
      <UContentToc
        :title="toc?.title"
        :links="page.body?.toc?.links"
      >
        <template
          v-if="toc?.bottom"
          #bottom
        >
          <div
            class="hidden lg:block space-y-6"
            :class="{ '!mt-6': page.body?.toc?.links?.length }"
          >
            <USeparator
              v-if="page.body?.toc?.links?.length"
              type="dashed"
            />
            <UPageLinks
              :title="toc.bottom.title"
              :links="links"
            />
          </div>
        </template>
      </UContentToc>
    </template>
  </UPage>
</template>

<style scoped>
/**
 * 视觉隐藏：保留在 DOM 中供 AI 智能体读取，
 * 同时对屏幕阅读器和普通用户不可见。
 */
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
