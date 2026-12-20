import { pageSeo } from '../src/pageSeo';
export const onRequest: PagesFunction = async (context) => {
  const url = new URL(context.request.url);
  if (url.hostname.toLowerCase() === 'www.perquindeleon.com') {
    url.hostname = 'perquindeleon.com';
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }
  const metadata = pageSeo(url.pathname);
  const response = await context.next();
  if (!metadata || !response.headers.get('Content-Type')?.includes('text/html')) return response;

  // Social previews read the initial HTML before React runs.
  const html = new HTMLRewriter()
    .on('title', { element(el) { el.setInnerContent(metadata.title); } })
    .on('head', { element(el) {
      el.append(`<link rel="canonical" href="${metadata.url}">`, { html: true });
    } });
  for (const [name, value] of Object.entries(metadata.tags)) {
    html.on(`meta[${name.startsWith('og:') ? 'property' : 'name'}="${name}"]`, {
      element(el) { el.setAttribute('content', value); },
    });
  }
  return html.transform(response);
};
