import { describe, expect, it } from 'vitest'
import {
  buildRedirectHtml,
  LEGACY_REDIRECTS,
  resolveRedirectFilePath,
  resolveTargetHtmlPath
} from '../../shared/seo/legacy-redirects'

describe('LEGACY_REDIRECTS', () => {
  it('maps every legacy path to a canonical trailing-slash internal route', () => {
    const entries = Object.entries(LEGACY_REDIRECTS)
    expect(entries.length).toBeGreaterThanOrEqual(20)
    for (const [from, to] of entries) {
      expect(from.startsWith('/')).toBe(true)
      expect(to.startsWith('/')).toBe(true)
      expect(to.endsWith('/')).toBe(true)
      expect(from).not.toBe(to)
      expect(to).not.toContain('.html')
    }
  })
})

describe('resolveRedirectFilePath', () => {
  it('keeps .html paths as direct files', () => {
    expect(resolveRedirectFilePath('/flows/long-night-dream.html')).toBe('flows/long-night-dream.html')
  })

  it('maps extensionless paths to directory index.html', () => {
    expect(resolveRedirectFilePath('/gists/emoji')).toBe('gists/emoji/index.html')
    expect(resolveRedirectFilePath('/flows/_fourty-two/blind-sight/')).toBe('flows/_fourty-two/blind-sight/index.html')
  })
})

describe('resolveTargetHtmlPath', () => {
  it('resolves root and nested canonical routes', () => {
    expect(resolveTargetHtmlPath('/')).toBe('index.html')
    expect(resolveTargetHtmlPath('/flows/long-night-dream/')).toBe('flows/long-night-dream/index.html')
  })
})

describe('buildRedirectHtml', () => {
  it('emits meta refresh, canonical, noindex and escaped fallback link', () => {
    const html = buildRedirectHtml('/flows/long-night-dream/', 'https://lionad.art')
    expect(html).toContain('<meta name="robots" content="noindex, follow">')
    expect(html).toContain('<link rel="canonical" href="https://lionad.art/flows/long-night-dream/">')
    expect(html).toContain('<meta http-equiv="refresh" content="0; url=/flows/long-night-dream/">')
    expect(html).toContain('location.replace("/flows/long-night-dream/")')
  })

  it('escapes dangerous characters and rejects relative targets', () => {
    const html = buildRedirectHtml('/a"b<c/', 'https://lionad.art')
    expect(html).not.toContain('"/a"b<c/"')
    expect(html).toContain('\\u003c')
    expect(() => buildRedirectHtml('relative/path/', 'https://lionad.art')).toThrow()
  })
})
