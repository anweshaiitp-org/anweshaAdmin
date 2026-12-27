const ALLOWED = new Set(['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'H4', 'BLOCKQUOTE', 'CODE', 'PRE', 'HR', 'SPAN', 'DIV', 'A']);
const DROPPED = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'SVG', 'MATH', 'NOSCRIPT']);

const cleanInto = (source: Node, target: Node, doc: Document) => {
  source.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      target.appendChild(doc.createTextNode(node.textContent || ''));
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const element = node as Element;
    const tag = element.tagName.toUpperCase();
    if (DROPPED.has(tag)) return;
    if (!ALLOWED.has(tag)) {
      cleanInto(element, target, doc);
      return;
    }
    const copy = doc.createElement(tag);
    const href = tag === 'A' ? element.getAttribute('href') || '' : '';
    if (/^(https?:|mailto:)/i.test(href.trim())) {
      copy.setAttribute('href', href.trim());
      copy.setAttribute('target', '_blank');
      copy.setAttribute('rel', 'noopener noreferrer');
    }
    cleanInto(element, copy, doc);
    target.appendChild(copy);
  });
};

/** Keeps simple formatting and drops everything that could run code: scripts, event handlers, styles and frames. */
export const safeHtml = (html: string | null | undefined): string => {
  if (!html || typeof window === 'undefined') return '';
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const holder = parsed.createElement('div');
  cleanInto(parsed.body, holder, parsed);
  return holder.innerHTML;
};
