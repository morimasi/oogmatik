import React, { useState } from 'react';
import { X, Sparkles, Loader2, Check, Wand2 } from 'lucide-react';
import DOMPurify from 'isomorphic-dompurify';
import { safeFetch, getAuthHeaders } from '../../../../utils/apiClient';
import { useAuthStore } from '../../../../store/useAuthStore';
import { MODEL_AGENTIC_FLASH } from '../../../../services/geminiClient';

interface AIVectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (svgContent: string, label: string) => void;
}

const EXAMPLE_PROMPTS = [
  'Disleksi dostu renkli abaküs çizimi',
  'Basit 2D üçgen prizma açınımı',
  'Gülümseyen eğitici baykuş maskotu',
  'Basit güneş ve bulut illüstrasyonu',
  '4 basamaklı başarı merdiveni şeması',
  'Su döngüsü basit infografik çizimi',
];

const SVG_SYSTEM_INSTRUCTION = `Sen Ordinaryüs Baş Grafiker Prof. Dr. Görkem Çetin'sin.
Kullanıcının istediği konuya uygun, yüksek kontrastlı, disleksi dostu, sıfır bilişsel yüklü saf bir SVG vektör çizimi üret.
KURALLAR:
- Yanıtı JSON olarak döndür: { "svg": "<svg viewBox=\\"0 0 240 240\\" xmlns=\\"http://www.w3.org/2000/svg\\">...</svg>" }
- WCAG AA/AAA onaylı renk paleti kullan: #4F46E5, #0D9488, #E11D48, #F59E0B, #1E293B, #EEF2FF.
- Sadece temiz geometrik öğeler (<path>, <rect>, <circle>, <ellipse>, <polygon>, <line>, <text>) kullan; karmaşık filtreler veya <foreignObject> kullanma.`;

export const AIVectorModal: React.FC<AIVectorModalProps> = ({
  isOpen,
  onClose,
  onInsert,
}) => {
  const { user } = useAuthStore();
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedSvg, setGeneratedSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const extractAndNormalizeSvg = (raw: string): string | null => {
    const cleaned = raw.replace(/```svg/gi, '').replace(/```/g, '').trim();
    const match = /<svg[\s\S]*?<\/svg>/i.exec(cleaned);
    if (!match) return null;
    const sanitized = DOMPurify.sanitize(match[0], {
      USE_PROFILES: { svg: true, svgFilters: true },
    });
    if (!sanitized || !sanitized.includes('<svg')) return null;
    return sanitized;
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const fullPrompt = `${prompt.trim()}. Disleksi ve özel eğitim dostu, sıfır bilişsel yüklü, yüksek kontrastlı temiz saf SVG vektör çizimi üret.`;
      const data = await safeFetch<Record<string, unknown>>('/api/generate', {
        method: 'POST',
        headers: await getAuthHeaders(user?.id ?? 'anonymous', user?.role ?? 'teacher'),
        body: JSON.stringify({
          prompt: fullPrompt,
          systemInstruction: SVG_SYSTEM_INSTRUCTION,
          model: MODEL_AGENTIC_FLASH,
          userId: user?.id ?? 'anonymous',
          schema: {
            type: 'object',
            properties: {
              svg: { type: 'string' },
            },
            required: ['svg'],
          },
        }),
      });

      const rawSvg =
        typeof data === 'string'
          ? data
          : String(data.svg || data.code || data.text || '');

      const sanitized = extractAndNormalizeSvg(rawSvg);
      if (sanitized) {
        setGeneratedSvg(sanitized);
      } else {
        setGeneratedSvg(null);
        setError('AI yanıtında geçerli bir SVG çizimi bulunamadı. Lütfen daha net bir açıklama ile tekrar deneyin.');
      }
    } catch (err) {
      setGeneratedSvg(null);
      setError(err instanceof Error ? err.message : 'AI vektör servisine ulaşılamadı.');
    } finally {
      setLoading(false);
    }
  };

  const handleInsert = () => {
    if (generatedSvg) {
      const sanitized = extractAndNormalizeSvg(generatedSvg);
      if (sanitized) {
        onInsert(sanitized, prompt.slice(0, 20) || 'ai-vektor');
        onClose();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-[var(--text-primary)] font-['Lexend']">
        <header className="flex items-center justify-between border-b border-[var(--border-color)] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600">
              <Sparkles size={18} />
            </span>
            <div>
              <h3 className="text-sm font-black tracking-tight">AI Vektör &amp; Çizim Asistanı</h3>
              <p className="text-[10px] font-bold text-[var(--text-muted)]">
                Gemini ile saf SVG pedagojik vektör üretin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <X size={16} />
          </button>
        </header>

        <div className="p-4 space-y-4 overflow-y-auto">
          <div>
            <span className="mb-1.5 block text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              Örnek İstekler
            </span>
            <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[var(--bg-secondary)]/50 border border-[var(--border-color)]">
              {EXAMPLE_PROMPTS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPrompt(item)}
                  className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-paper)] px-2 py-1 text-[10px] font-bold hover:border-purple-500 hover:text-purple-600 transition-colors"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              Nasıl bir vektör çizim istiyorsunuz?
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void handleGenerate()}
                placeholder="Örn: 5 parçalı yapboz şeması, koordinat sistemi..."
                className="flex-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-bold outline-none focus:border-purple-500"
              />
              <button
                type="button"
                onClick={() => void handleGenerate()}
                disabled={loading || !prompt.trim()}
                className="flex items-center gap-1 rounded-xl bg-purple-600 px-3 py-2 text-xs font-bold text-white shadow-md hover:bg-purple-700 disabled:opacity-50"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}
                <span>Üret</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-2.5 text-xs font-bold text-rose-600">
              {error}
            </div>
          )}

          {generatedSvg && (
            <div>
              <span className="mb-1.5 block text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                Üretilen Vektör Önizleme
              </span>
              <div
                className="flex min-h-[160px] max-h-[240px] items-center justify-center rounded-xl border border-dashed border-purple-500/40 bg-white p-4 shadow-inner overflow-hidden [&>svg]:max-h-full [&>svg]:w-auto"
                dangerouslySetInnerHTML={{ __html: generatedSvg }}
              />
            </div>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-[var(--border-color)] px-4 py-3 bg-[var(--bg-secondary)]/30">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-color)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
          >
            İptal
          </button>
          <button
            type="button"
            onClick={handleInsert}
            disabled={!generatedSvg}
            className="flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-1.5 text-xs font-bold text-white shadow-md hover:bg-purple-700 disabled:opacity-50"
          >
            <Check size={14} /> Tuvale Yerleştir
          </button>
        </footer>
      </div>
    </div>
  );
};
