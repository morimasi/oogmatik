import type { JSONContent } from '@tiptap/core';
import { saveAs } from 'file-saver';
import type { ExportResult, HybridDocumentSchema } from '../types/editor.types';

/**
 * Hibrit Belge & Vektör Stüdyosu — Tiptap JSONContent → Markdown dönüştürücü.
 *
 * Sıfır harici bağımlılık; doğrudan Vitest altında doğrulanır.
 * Başlık, paragraf, vurgu (bold/italic/strike/code), liste, alıntı, tablo
 * ve görsel düğümlerini temiz GitHub Flavored Markdown formatına çevirir.
 */

const renderInline = (nodes: JSONContent[] | undefined): string => {
  if (!Array.isArray(nodes)) return '';
  return nodes
    .map((node) => {
      if (node.type === 'hardBreak') return '  \n';
      if (node.type !== 'text' || typeof node.text !== 'string') return '';
      let text = node.text;
      const marks = Array.isArray(node.marks) ? node.marks : [];
      marks.forEach((mark) => {
        if (!mark || typeof mark !== 'object') return;
        switch (mark.type) {
          case 'bold':
            text = `**${text}**`;
            break;
          case 'italic':
            text = `*${text}*`;
            break;
          case 'strike':
            text = `~~${text}~~`;
            break;
          case 'code':
            text = `\`${text}\``;
            break;
          case 'link': {
            const href =
              mark.attrs && typeof mark.attrs.href === 'string' ? mark.attrs.href : '';
            if (href) text = `[${text}](${href})`;
            break;
          }
          default:
            break;
        }
      });
      return text;
    })
    .join('');
};

const renderTable = (node: JSONContent): string => {
  const rows = Array.isArray(node.content) ? node.content : [];
  if (!rows.length) return '';
  const matrix = rows.map((row) => {
    const cells = Array.isArray(row.content) ? row.content : [];
    return cells.map((cell) => {
      const paragraphs = Array.isArray(cell.content) ? cell.content : [];
      return paragraphs
        .map((p) => renderInline(p.content).replace(/\|/g, '\\|').trim())
        .filter(Boolean)
        .join(' ');
    });
  });
  const colCount = Math.max(...matrix.map((r) => r.length), 0);
  if (colCount === 0) return '';

  const normalizeRow = (r: string[]) => {
    const padded = [...r];
    while (padded.length < colCount) padded.push('');
    return `| ${padded.join(' | ')} |`;
  };

  const lines = [
    normalizeRow(matrix[0]),
    `| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`,
    ...matrix.slice(1).map(normalizeRow),
  ];
  return lines.join('\n');
};

const renderBlock = (node: JSONContent, listDepth = 0): string => {
  switch (node.type) {
    case 'heading': {
      const level = Math.min(6, Math.max(1, Number(node.attrs?.level ?? 1)));
      return `${'#'.repeat(level)} ${renderInline(node.content).trim()}`;
    }
    case 'paragraph':
      return renderInline(node.content).trimEnd();
    case 'blockquote': {
      const inner = (Array.isArray(node.content) ? node.content : [])
        .map((child) => renderBlock(child, listDepth))
        .filter(Boolean)
        .join('\n');
      return inner
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n');
    }
    case 'bulletList':
      return (Array.isArray(node.content) ? node.content : [])
        .map((item) => {
          const indent = '  '.repeat(listDepth);
          const body = (Array.isArray(item.content) ? item.content : [])
            .map((child) => renderBlock(child, listDepth + 1))
            .filter(Boolean)
            .join('\n');
          return `${indent}- ${body}`;
        })
        .join('\n');
    case 'orderedList':
      return (Array.isArray(node.content) ? node.content : [])
        .map((item, idx) => {
          const indent = '  '.repeat(listDepth);
          const body = (Array.isArray(item.content) ? item.content : [])
            .map((child) => renderBlock(child, listDepth + 1))
            .filter(Boolean)
            .join('\n');
          return `${indent}${idx + 1}. ${body}`;
        })
        .join('\n');
    case 'codeBlock': {
      const lang = typeof node.attrs?.language === 'string' ? node.attrs.language : '';
      const code = (Array.isArray(node.content) ? node.content : [])
        .map((child) => (typeof child.text === 'string' ? child.text : ''))
        .join('');
      return `\`\`\`${lang}\n${code}\n\`\`\``;
    }
    case 'horizontalRule':
      return '---';
    case 'image': {
      const src = typeof node.attrs?.src === 'string' ? node.attrs.src : '';
      const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt : 'Görsel';
      return src ? `![${alt}](${src})` : '';
    }
    case 'table':
      return renderTable(node);
    default:
      if (Array.isArray(node.content)) {
        return node.content.map((child) => renderBlock(child, listDepth)).filter(Boolean).join('\n\n');
      }
      return '';
  }
};

export const jsonContentToMarkdown = (doc: JSONContent | null | undefined): string => {
  if (!doc || !Array.isArray(doc.content)) return '';
  return doc.content
    .map((block) => renderBlock(block))
    .filter((section) => section.trim().length > 0)
    .join('\n\n');
};

export const documentToMarkdown = (doc: HybridDocumentSchema): string => {
  const parts: string[] = [];
  if (doc.title.trim()) {
    parts.push(`# ${doc.title.trim()}`);
  }
  doc.pages.forEach((page, index) => {
    const body = jsonContentToMarkdown(page.doc);
    if (!body) return;
    if (doc.pages.length > 1) {
      parts.push(`## ${index + 1}. ${page.name}\n\n${body}`);
    } else {
      parts.push(body);
    }
  });
  return parts.join('\n\n---\n\n');
};

const safeFileName = (value: string, fallback = 'hibrit-belge'): string => {
  const cleaned = value
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return (cleaned || fallback).slice(0, 90);
};

export const exportDocumentToMarkdown = (doc: HybridDocumentSchema): ExportResult => {
  const content = documentToMarkdown(doc);
  if (!content.trim()) {
    return { ok: false, message: 'Dışa aktarılacak metin içeriği bulunamadı.' };
  }
  try {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    saveAs(blob, `${safeFileName(doc.title)}.md`);
    return { ok: true, message: 'Markdown (.md) dosyası indirildi.' };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'Markdown oluşturulamadı.',
    };
  }
};
