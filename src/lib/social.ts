import { site } from '../data/site';
import { isSafeExternalUrl } from './urls';

export const isMail = (url: string) => url.toLowerCase().startsWith('mailto:');

/** The mark of the network, or a plain sign when there is none. */
function iconOf(url: string) {
  const host = isMail(url) ? '' : new URL(url).hostname.replace(/^www\./, '');
  if (host === 'instagram.com') return 'instagram';
  if (host === 'x.com' || host === 'twitter.com') return 'x';
  if (host === 'pixiv.net') return 'pixiv';
  return host ? 'external' : 'plane';
}

export const contactLinks = site.contactLinks
  .filter((link) => isSafeExternalUrl(link.url))
  .map((link) => ({ ...link, icon: iconOf(link.url), rel: isMail(link.url) ? undefined : 'noopener noreferrer' }) as const);
