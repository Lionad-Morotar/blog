import { appendResponseHeader } from 'h3'

const MD_ALTERNATE_RE = /<link[^>]*rel="alternate"[^>]*type="text\/markdown"[^>]*href="([^"]+\.md)"/i

/**
 * 在 SSG 预渲染 HTML 时提取页面声明的 Markdown 同源 URL，
 * 通过 Nitro 官方的 x-nitro-prerender 响应头加入预渲染队列，
 * 确保 GitHub Pages 纯静态托管下每个 .md alternate 链接都返回真实 200 Markdown。
 */
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:response', (response, { event }) => {
    if (event.path.endsWith('.md')) return
    if (typeof response.body !== 'string') return
    const match = response.body.match(MD_ALTERNATE_RE)
    const mdHref = match?.[1]
    if (!mdHref || !mdHref.startsWith('/')) return
    appendResponseHeader(event, 'x-nitro-prerender', encodeURI(mdHref).replace(/,/g, '%2C'))
  })
})
