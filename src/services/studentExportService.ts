/**
 * Öğrenci modülleri için ortak dışa aktarma ve izole yazdırma servisi.
 * Tüm çıktılar anonim referans (OGR- hash) ve KVKK notu ile üretilir.
 */

export const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Tarayıcıda dosya indirir. Sunucu tarafında sessizce false döner. */
export const downloadFile = (filename: string, content: string, mimeType: string): boolean => {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return false;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return true;
};

export const KVKK_EXPORT_NOTE =
  'Bu çıktı KVKK Madde 6 uyarınca anonim öğrenci referansı ile üretilmiştir; ad, tanı ve iletişim bilgisi içermez.';

/** Anonim dışa aktarma çıktılarında kullanılan ortak KVKK bloğu. */
export const KVKK_EXPORT_META = { anonymized: true, note: KVKK_EXPORT_NOTE } as const;

/** Tarihi Türkçe kısa biçimde yazar; geçersiz tarihte tire döner. */
export const formatTrDate = (value: string | number | Date): string => {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString('tr-TR');
};

/** Tüm modüller için ortak A4, Lexend ve izole yazdırma HTML belgesi üretir. */
export const buildIsolatedDocument = (
  title: string,
  bodyHtml: string,
  footerNote: string = KVKK_EXPORT_NOTE
): string => `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  @page { size: A4; margin: 16mm; }
  body { font-family: Lexend, 'Segoe UI', sans-serif; color: #1e293b; font-size: 11pt; }
  h1 { font-size: 16pt; margin: 0 0 4mm; }
  h2 { font-size: 12pt; margin: 6mm 0 2mm; }
  .meta { font-size: 9pt; color: #475569; margin-bottom: 6mm; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #cbd5e1; padding: 2mm; text-align: left; font-size: 9.5pt; vertical-align: top; }
  th { background: #f1f5f9; }
  .footer { margin-top: 6mm; font-size: 8pt; color: #64748b; border-top: 1px solid #cbd5e1; padding-top: 2mm; }
</style>
</head>
<body>
${bodyHtml}
<div class="footer">${escapeHtml(footerNote)}</div>
</body>
</html>`;

/**
 * HTML belgesini gizli iframe içinde yazdırır.
 * Uygulama kabuğunu değil yalnızca verilen belgeyi basar.
 */
export const printHtmlDocument = (html: string): boolean => {
  if (typeof document === 'undefined') return false;
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!frameDoc) {
    iframe.remove();
    return false;
  }

  frameDoc.open();
  frameDoc.write(html);
  frameDoc.close();

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => iframe.remove(), 1000);
    }
  }, 150);
  return true;
};
