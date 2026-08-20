export function emptyDoc() {
  return { type: 'doc', content: [{ type: 'paragraph' }] };
}

export function plainTextToTiptap(text: string) {
  const lines = text.split(/\r?\n/);
  const content = lines.map((line) => ({
    type: 'paragraph',
    content: line.length ? [{ type: 'text', text: line }] : [],
  }));
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] };
}

// Minimal markdown -> Tiptap JSON conversion: headings, bullet/numbered lists, and paragraphs.
export function markdownToTiptap(markdown: string) {
  const lines = markdown.split(/\r?\n/);
  const content: Record<string, unknown>[] = [];
  let listBuffer: string[] = [];
  let listType: 'bulletList' | 'orderedList' | null = null;

  const flushList = () => {
    if (listType && listBuffer.length) {
      content.push({
        type: listType,
        content: listBuffer.map((item) => ({
          type: 'listItem',
          content: [{ type: 'paragraph', content: item ? [{ type: 'text', text: item }] : [] }],
        })),
      });
    }
    listBuffer = [];
    listType = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const headingMatch = /^(#{1,2})\s+(.*)$/.exec(line);
    const bulletMatch = /^[-*]\s+(.*)$/.exec(line);
    const orderedMatch = /^\d+\.\s+(.*)$/.exec(line);

    if (headingMatch) {
      flushList();
      const level = headingMatch[1].length;
      content.push({
        type: 'heading',
        attrs: { level },
        content: headingMatch[2] ? [{ type: 'text', text: headingMatch[2] }] : [],
      });
      continue;
    }

    if (bulletMatch) {
      if (listType !== 'bulletList') flushList();
      listType = 'bulletList';
      listBuffer.push(bulletMatch[1]);
      continue;
    }

    if (orderedMatch) {
      if (listType !== 'orderedList') flushList();
      listType = 'orderedList';
      listBuffer.push(orderedMatch[1]);
      continue;
    }

    flushList();
    if (line.length === 0) continue;
    content.push({ type: 'paragraph', content: [{ type: 'text', text: line }] });
  }
  flushList();

  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] };
}
