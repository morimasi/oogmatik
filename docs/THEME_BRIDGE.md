# Tema Köprüsü (theme-bridge.css) — Bakım Rehberi

## Amaç

`src/styles/theme-bridge.css`, kaynak kodda kullanılan sabit Tailwind renk yardımcı sınıflarını
(`bg-zinc-50`, `text-indigo-600`, `border-slate-200`, ...) seçili tema token'larına
bağlar. Böylece tema değiştiğinde bu sınıflar da temayla birlikte güncellenir.

## İlgili Dosyalar

- Üretici betik: `scripts/generate-theme-bridge.mjs`
- Çıktı: `src/styles/theme-bridge.css` (otomatik üretilir, elle düzenlenmez)
- Import: `src/index.tsx` (`import './styles/theme-bridge.css';`)
- Tema tokenları: `src/styles/theme-tokens.css`, `src/styles/theme-oled.css`
- Testler: `tests/appearanceSurface.test.ts`

## Yeniden Üretme

```bash
npm run generate:theme-bridge
```

Betik proje kökünden veya başka bir dizinden çalıştırılabilir. `src/` altındaki `.ts`/`.tsx`
dosyalarını tarar ve çıktıyı `src/styles/theme-bridge.css` olarak yazar.

## Ne Zaman Yeniden Üretmeli

- Yeni Tailwind renk yardımcı sınıfı kullanıldığında.
- Tema token adları değiştiğinde.
- Köprü kapsamı veya eşleme mantığı değiştirildiğinde.

## Kapsam Dışı Yüzeyler

Yazdırma (`.worksheet-page`) ve ön izleme (`.preview-surface`) yüzeyleri köprü seçicilerinden
`:not(.worksheet-page, .worksheet-page *, .preview-surface, .preview-surface *)` ile hariç tutulur.
Bu sayede A4 baskı ve ön izleme alanları tema renklerinden etkilenmez.

## Üretim Notları

- Betik çıktıyı üretirken iki son işlem uygular:
  - Çift `;;` temizlenir.
  - `PLACEHOLDER::` öneki `color:` ile değiştirilir (placeholder seçicileri için).
- Bu işlemler betiğin içindedir; çıktı elle düzenlenirse tutarsızlık oluşabilir.
- Üretilen dosya birebir aynı kalacak şekilde yeniden üretilebilir (git diff boş olmalıdır).

## Doğrulama

```bash
npx tsc --noEmit
npx vitest run tests/appearanceSurface.test.ts
```
