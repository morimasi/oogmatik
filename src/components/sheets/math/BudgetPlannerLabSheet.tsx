import React from 'react';

export interface BudgetPlannerSheetPayload {
  theme: string;
  themeLabel: string;
  budgetLimit: number;
  discountRate: number;
  items: Array<{ id: string; name: string; price: number }>;
  allTotal: number;
  allAfterDiscount: number;
  allRemaining: number;
  includeChangeBox?: boolean;
  includeReceipt?: boolean;
  includeSelfEval?: boolean;
  showAnswerKey?: boolean;
  difficulty?: string;
}

interface BudgetPlannerLabSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    budgetPlannerData?: BudgetPlannerSheetPayload;
  };
}

export const BudgetPlannerLabSheet: React.FC<BudgetPlannerLabSheetProps> = ({ data }) => {
  const payload = data.budgetPlannerData;
  if (!payload || !Array.isArray(payload.items) || payload.items.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 font-lexend">Bütçe simülasyonu verisi hazırlanamadı.</div>
    );
  }

  const includeChangeBox = payload.includeChangeBox !== false;
  const includeReceipt = payload.includeReceipt !== false;
  const includeSelfEval = payload.includeSelfEval !== false;
  const showAnswerKey = Boolean(payload.showAnswerKey);

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Başlık */}
      <div className="rounded-2xl border-2 border-amber-500 bg-amber-50 p-4 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center text-xl shrink-0">
              🛒
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Gerçek Hayat Bütçe Simülasyonu'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500 text-white">
              {data.difficulty || payload.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.themeLabel} · Bütçe: {payload.budgetLimit} TL
              {payload.discountRate > 0 ? ` · %${payload.discountRate} indirim` : ''}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-2 mt-3 border-t border-amber-200 text-[11px] text-slate-700">
          {['Ad Soyad', 'Sınıf', 'Tarih'].map((label) => (
            <div key={label} className="flex items-end gap-1.5">
              <span className="font-bold whitespace-nowrap">{label}:</span>
              <span className="flex-1 border-b border-dashed border-amber-400 h-4" />
            </div>
          ))}
        </div>
      </div>

      {/* Ürün Kartları */}
      <div className="break-inside-avoid">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-2">
          🏷️ {payload.themeLabel} Ürünleri
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 print:grid-cols-3 gap-2.5">
          {payload.items.map((item, index) => (
            <div
              key={item.id}
              className="rounded-2xl border-2 border-slate-300 bg-white p-3 flex items-center justify-between shadow-sm"
            >
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black flex items-center justify-center">
                  {index + 1}
                </span>
                <span className="text-xs font-bold text-slate-800">{item.name}</span>
              </div>
              <span className="text-xs font-black text-amber-700 bg-amber-50 border border-amber-300 rounded-lg px-2 py-0.5">
                {item.price} TL
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Alışveriş Tablosu */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white overflow-hidden break-inside-avoid shadow-sm">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-slate-900 text-white">
              <th className="text-left px-3 py-2 font-extrabold">Ürün</th>
              <th className="text-center px-3 py-2 font-extrabold">Birim Fiyat</th>
              <th className="text-center px-3 py-2 font-extrabold">Adet</th>
              <th className="text-center px-3 py-2 font-extrabold">Ara Toplam</th>
            </tr>
          </thead>
          <tbody>
            {payload.items.map((item) => (
              <tr key={item.id} className="border-t border-slate-200">
                <td className="px-3 py-2 font-bold text-slate-800">{item.name}</td>
                <td className="px-3 py-2 text-center font-semibold text-slate-700">{item.price} TL</td>
                <td className="px-3 py-2 text-center">
                  <span className="inline-block w-14 border-b border-dashed border-slate-400">&nbsp;</span>
                </td>
                <td className="px-3 py-2 text-center font-semibold text-slate-700">______ TL</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bütçe & Para Üstü */}
      {includeChangeBox && (
        <div className="grid grid-cols-2 md:grid-cols-4 print:grid-cols-4 gap-2.5 break-inside-avoid">
          {[
            { label: 'Bütçe', value: `${payload.budgetLimit} TL`, filled: true },
            { label: 'Genel Toplam', value: '______ TL', filled: false },
            ...(payload.discountRate > 0
              ? [{ label: `İndirim (%${payload.discountRate})`, value: '______ TL', filled: false }]
              : []),
            { label: 'Kalan Para / Para Üstü', value: '______ TL', filled: false },
          ].map((box) => (
            <div
              key={box.label}
              className="rounded-xl border-2 border-slate-300 bg-white px-3 py-2.5 flex flex-col gap-1"
            >
              <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                {box.label}
              </span>
              <span className={`text-sm font-black ${box.filled ? 'text-amber-700' : 'text-slate-800'}`}>
                {box.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Fiş / Fatura */}
      {includeReceipt && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50 p-3 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 mb-2">
            🧾 Fiş / Fatura
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-[11px] text-slate-700">
            <div className="border-b border-dotted border-slate-400 h-5" />
            <div className="border-b border-dotted border-slate-400 h-5" />
            <div className="border-b border-dotted border-slate-400 h-5" />
            <div className="border-b border-dotted border-slate-400 h-5" />
          </div>
          <div className="mt-2 pt-2 border-t border-slate-300 flex items-center justify-between text-[11px] font-bold text-slate-800">
            <span>Ödenecek Tutar:</span>
            <span>______________ TL</span>
          </div>
        </div>
      )}

      {/* Cevap Anahtarı + Öz Değerlendirme + Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {showAnswerKey && (
          <div className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-[10px] text-slate-700">
            <strong className="font-bold text-slate-900">Cevap Anahtarı (tüm ürünler):</strong> Ara toplam{' '}
            {payload.allTotal} TL
            {payload.discountRate > 0
              ? ` · %${payload.discountRate} indirimli tutar ${payload.allAfterDiscount} TL`
              : ''}{' '}
            · {payload.budgetLimit} TL bütçeden kalan {payload.allRemaining} TL
          </div>
        )}
        {includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Hesaplarken nasıldım?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span>😊 Kolayca Yaptım</span>
              <span>😐 Yardım Aldım</span>
              <span>💪 Tekrar Deneyeceğim</span>
            </div>
          </div>
        )}
        {data.pedagogicalNote && (
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
            <strong className="font-bold text-slate-900">Öğretmen Notu:</strong> {data.pedagogicalNote}
          </div>
        )}
      </div>
    </div>
  );
};

export default BudgetPlannerLabSheet;
