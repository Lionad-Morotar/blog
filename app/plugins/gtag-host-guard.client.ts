const ANALYTICS_HOSTS = new Set(['lionad.art'])

export default defineNuxtPlugin(() => {
  if (!ANALYTICS_HOSTS.has(window.location.hostname)) return
  useGtag().initialize()
})
