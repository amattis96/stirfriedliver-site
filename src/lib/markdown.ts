import { Marked, type RendererObject, type Tokens } from 'marked';
import { isSafeExternalUrl, sitePath } from './urls';

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function createSafeRenderer(): RendererObject {
  return {
    html(token: Tokens.HTML | Tokens.Tag) {
      return escapeHtml(token.text);
    },
    image() {
      // Inline Markdown images are intentionally disallowed; images live in dedicated fields.
      return '';
    },
    link({ href, title, tokens }: Tokens.Link) {
      const inner = this.parser.parseInline(tokens);
      const rawHref = (href ?? '').trim();
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';

      if (rawHref.startsWith('/') && !rawHref.startsWith('//') && !rawHref.includes('..')) {
        return `<a href="${escapeHtml(sitePath(rawHref))}"${titleAttr}>${inner}</a>`;
      }

      if (isSafeExternalUrl(rawHref)) {
        const isMailto = rawHref.toLowerCase().startsWith('mailto:');
        const relAttr = isMailto ? '' : ' rel="noopener noreferrer"';
        return `<a href="${escapeHtml(rawHref)}"${titleAttr}${relAttr}>${inner}</a>`;
      }

      return inner;
    },
  };
}

export function renderSafeMarkdown(markdown: string): string {
  if (!markdown || !markdown.trim()) return '';
  const instance = new Marked({
    gfm: true,
    breaks: false,
  });
  instance.use({ renderer: createSafeRenderer() });
  const output = instance.parse(markdown, { async: false });
  return typeof output === 'string' ? output : '';
}

export function deriveSummary(body: string, maxLength = 180): string {
  const plain = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#*_>`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) return plain;
  const sliced = plain.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}
