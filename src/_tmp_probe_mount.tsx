import React from 'react';
import { createRoot } from 'react-dom/client';
import { SheetRenderer } from './components/SheetRenderer';
import { activityService } from './services/generators/ActivityService';
import type { ActivityType, StyleSettings } from './types';

const probeSettings: StyleSettings = {
  fontSize: 'orta',
  scale: 1,
  borderColor: '#000000',
  borderWidth: 2,
  margin: 5,
  columns: 1,
  gap: 20,
  orientation: 'portrait',
  themeBorder: 'none',
  contentAlign: 'left',
  fontWeight: 'normal',
  fontStyle: 'normal',
  visualStyle: 'card',
  showMascot: false,
  showStudentInfo: false,
  showTitle: true,
  showInstruction: true,
  showImage: true,
  showFooter: true,
  showAnswers: false,
  showClues: true,
  footerText: 'Bursa Disleksi EduMind • Nöro-Mimari Motoru v7.0',
  smartPagination: true,
  fontFamily: 'Lexend, sans-serif',
  lineHeight: 1.6,
  letterSpacing: 0,
  wordSpacing: 0,
  paragraphSpacing: 20,
  gutter: 20,
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function mountActivity(
  type: string,
  options: Record<string, unknown> = {}
): Promise<Record<string, unknown>> {
  const response = await activityService.generate(type as unknown as ActivityType, {
    worksheetCount: 1,
    difficulty: 'Kolay',
    mode: 'fast',
    ...options,
  } as never);
  const pages = (response as Record<string, unknown>).data as Array<Record<string, unknown>>;
  const firstPage = Array.isArray(pages) ? pages[0] : pages;

  const container = document.createElement('div');
  container.id = 'print-container';
  container.style.cssText =
    'display:flex;flex-direction:column;gap:32px;align-items:center;background:#e5e7eb;padding:24px;';
  document.body.innerHTML = '';
  document.body.style.margin = '0';
  document.body.appendChild(container);

  const root = createRoot(container);
  root.render(
    React.createElement(SheetRenderer, {
      activityType: type as unknown as ActivityType,
      data: firstPage as never,
      settings: probeSettings,
    })
  );
  await sleep(1200);

  const pageEls = Array.from(document.querySelectorAll<HTMLElement>('.worksheet-page'));
  return {
    pageCount: Array.isArray(pages) ? pages.length : 1,
    dataKeys: Object.keys(firstPage ?? {}),
    layoutBlocks: (firstPage?.layoutArchitecture as { blocks?: unknown[] } | undefined)?.blocks?.length ?? null,
    itemCount:
      ((firstPage?.items as unknown[] | undefined)?.length ??
        ((firstPage?.content as { items?: unknown[] } | undefined)?.items?.length ?? null)),
    worksheetPages: pageEls.length,
    printContainers: document.querySelectorAll('#print-container').length,
    dataPageIdx: document.querySelectorAll('[data-page-idx]').length,
    heights: pageEls.map((el) => Math.round(el.getBoundingClientRect().height)),
    texts: pageEls.map((el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 140)),
  };
}

interface TreeNode {
  tag: string;
  cls: string;
  height: number;
  text: string;
  children?: TreeNode[];
}

export function dumpPageTree(maxDepth = 5): TreeNode | null {
  const page = document.querySelector<HTMLElement>('.worksheet-page');
  if (!page) return null;

  const walk = (el: HTMLElement, depth: number): TreeNode => {
    const rect = el.getBoundingClientRect();
    const node: TreeNode = {
      tag: el.tagName.toLowerCase(),
      cls: typeof el.className === 'string' ? el.className.slice(0, 90) : '',
      height: Math.round(rect.height),
      text: (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 70),
    };
    if (depth < maxDepth) {
      const kids = Array.from(el.children).filter(
        (c): c is HTMLElement => c instanceof HTMLElement
      );
      if (kids.length > 0) node.children = kids.map((k) => walk(k, depth + 1));
    }
    return node;
  };

  return walk(page, 0);
}

export async function measureCurrent(selector = '.worksheet-page'): Promise<Record<string, unknown>> {
  const { collectPages } = await import('./utils/print/CaptureEngine');
  const { buildExportPages, releaseExportStage } = await import('./utils/print/SmartLayout');
  const pages = collectPages('#print-container');
  const exportPages = buildExportPages(pages, {
    paperSize: 'A4',
    marginMm: 8,
    continuationLabel: 'Devam',
    footerReservePx: 23,
  });
  const summary = exportPages.map((p) => {
    const text = (p.element.textContent ?? '').replace(/\s+/g, ' ').trim();
    return {
      index: p.index,
      continuation: p.isContinuation,
      height: Math.round(p.element.getBoundingClientRect().height),
      textLength: text.length,
      text: text.slice(0, 160),
    };
  });
  releaseExportStage();
  return {
    selectorMatches: document.querySelectorAll(selector).length,
    collectedPages: pages.length,
    exportPages: exportPages.length,
    summary,
  };
}
