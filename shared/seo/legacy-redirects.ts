export const LEGACY_REDIRECTS: Record<string, string> = {
  // 旧 VuePress .html 路径
  '/flows/long-night-dream.html': '/flows/long-night-dream/',
  '/flows/drinking-while-thinking.html': '/flows/drinking-while-thinking/',
  '/articles/no-more-if-else.html': '/articles/no-more-if-else/',
  '/articles/crack-the-slider.html': '/articles/crack-the-slider/',
  '/articles/use-gpt-learn-complex-frontend.html': '/articles/use-gpt-learn-complex-frontend/',
  '/articles/css-interesting.html': '/_achieved/2019-11/css-interesting/',
  '/articles/flow/stolen-time-from-god.html': '/flows/stealing-time-from-god/',
  '/articles/flow/my-shy.html': '/flows/shy/',
  '/articles/flow/expression-and-loneliness.html': '/flows/expression-and-loneliness/',
  '/articles/flow/misleading-and-assumptions.html': '/_achieved/2020-03/misleading-and-assumptions/',
  '/flows/fold/2020-3/misleading-and-assumptions.html': '/_achieved/2020-03/misleading-and-assumptions/',
  '/articles/source-code/ts/utility-types.html': '/source-code/_ts/utility-types/',
  '/books/9787121386695.html': '/_books/9787121386695/',
  // 旧 /gists/* 迁移到 /maps/*
  '/gists/emoji': '/maps/_computer/encoding/emoji/',
  '/gists/entropy': '/maps/_science/entropy/entropy/',
  '/gists/taro': '/maps/_cross-platform/taro/',
  // 旧拼写错误 _fourty-two -> _forty-two
  '/flows/_fourty-two/blind-sight': '/flows/_forty-two/blind-sight/',
  '/flows/_fourty-two/mature-child': '/flows/_forty-two/mature-child/',
  '/flows/_fourty-two/dark-room': '/flows/_forty-two/dark-room/',
  '/flows/_fourty-two/as-human': '/flows/_forty-two/as-human/',
  '/flows/_fourty-two/black-sun': '/flows/_forty-two/black-sun/',
  // 旧 /maps/* 目录迁移
  '/maps/_database/redis': '/maps/_database/nosql/redis/',
  '/maps/_software/design-patterns': '/maps/_software/design-patterns/design-patterns/',
  '/maps/_computer/segments/http-response-example': '/maps/_computer/network/segments/http-response-example/',
  '/maps/_ai/optimization': '/maps/_ai/models/optimization/',
  '/maps/_web/crawler': '/maps/_web/crawler/crawler/',
  '/maps/_programming/debug': '/maps/_programming/debugging/debugging/'
}

/**
 * 将旧路径映射为静态输出目录内的相对 HTML 文件路径。
 * 带 .html 后缀的文件直接写入原路径；目录型路径写入 <dir>/index.html。
 */
export function resolveRedirectFilePath(fromPath: string): string {
  const clean = fromPath.replace(/^\/+/, '')
  if (clean.endsWith('.html')) return clean
  return `${clean.replace(/\/+$/, '')}/index.html`
}

/**
 * 解析跳转目标在静态输出目录内的 HTML 文件路径（用于构建期校验目标真实存在）。
 */
export function resolveTargetHtmlPath(targetPath: string): string {
  const clean = targetPath.replace(/^\/+/, '').replace(/\/+$/, '')
  if (!clean) return 'index.html'
  if (clean.endsWith('.html')) return clean
  return `${clean}/index.html`
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/**
 * 生成供 GitHub Pages 使用的轻量重定向 HTML。
 * 含 meta refresh(0s)、canonical 与 JS location.replace，兼容爬虫与浏览器。
 */
export function buildRedirectHtml(targetPath: string, siteUrl: string): string {
  if (!targetPath.startsWith('/')) {
    throw new Error(`Redirect target must start with '/': ${targetPath}`)
  }
  const origin = siteUrl.replace(/\/+$/, '')
  const absoluteUrl = `${origin}${targetPath}`
  const escapedUrl = escapeHtmlAttr(absoluteUrl)
  const escapedPath = escapeHtmlAttr(targetPath)
  const jsonTarget = JSON.stringify(targetPath).replace(/</g, '\\u003c')

  return [
    '<!DOCTYPE html>',
    '<html lang="zh-cn">',
    '<head>',
    '<meta charset="utf-8">',
    '<title>Redirecting...</title>',
    '<meta name="robots" content="noindex, follow">',
    `<link rel="canonical" href="${escapedUrl}">`,
    `<meta http-equiv="refresh" content="0; url=${escapedPath}">`,
    `<script>location.replace(${jsonTarget})</script>`,
    '</head>',
    '<body>',
    `<p>Redirecting to <a href="${escapedPath}">${escapedUrl}</a></p>`,
    '</body>',
    '</html>'
  ].join('\n')
}
