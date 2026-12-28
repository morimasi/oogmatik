import React from 'react';
import { ProsodyRhythmPayload } from '../../../services/offlineGenerators/prosodyRhythmLab';

interface ProsodyRhythmLabSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    prosodyData?: ProsodyRhythmPayload;
  };
}

export const ProsodyRhythmLabSheet: React.FC<ProsodyRhythmLabSheetProps> = ({ data }) => {
  const payload = data.prosodyData;
  if (!payload) return null;

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div className="rounded-2xl border-2 border-teal-600 bg-teal-50/70 p-4 space-y-2.5 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-600 text-white flex items-center justify-center text-xl shrink-0 shadow-sm">
              🎵
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Vurgulu Prozodi & Ritim Okuma'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-teal-600 text-white">
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-teal-900">{payload.passageTitle}</span>
          </div>
        </div>

        {/* Öğrenci Bilgi Şeridi */}
        <div className="grid grid-cols-3 gap-4 pt-2 border-t border-teal-200 text-[11px] text-slate-700">
          <div className="flex items-end gap-1.5">
            <span className="font-bold whitespace-nowrap">Ad Soyad:</span>
            <span className="flex-1 border-b border-dashed border-slate-400 h-4" />
          </div>
          <div className="flex items-end gap-1.5">
            <span className="font-bold whitespace-nowrap">Sınıf:</span>
            <span className="flex-1 border-b border-dashed border-slate-400 h-4" />
          </div>
          <div className="flex items-end gap-1.5">
            <span className="font-bold whitespace-nowrap">Tarih:</span>
            <span className="flex-1 border-b border-dashed border-slate-400 h-4" />
          </div>
        </div>
      </div>

      {/* Durak & Vurgu Anahtarı */}
      {payload.includeRhythmKey && (
        <div className="grid grid-cols-3 gap-2.5 break-inside-avoid">
          {[
            { sym: '/', title: 'Kısa Nefes', desc: '1 saniye hafif durakla', bg: 'bg-sky-50 border-sky-300 text-sky-900' },
            { sym: '//', title: 'Tam Durak', desc: 'Nefes al ve 2 saniye dur', bg: 'bg-amber-50 border-amber-300 text-amber-900' },
            { sym: 'BÜYÜK', title: 'Vurgu', desc: 'Sesini biraz yükselterek oku', bg: 'bg-rose-50 border-rose-300 text-rose-900' },
          ].map((k) => (
            <div key={k.title} className={`rounded-xl border px-3 py-2 flex items-center gap-2.5 ${k.bg}`}>
              <span className="px-2 py-0.5 rounded-lg bg-white border border-current font-black text-xs shrink-0">
                {k.sym}
              </span>
              <div className="leading-tight">
                <div className="text-[10.5px] font-extrabold">{k.title}</div>
                <div className="text-[9px] opacity-80">{k.desc}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Ritmik Okuma Metni */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-6 break-inside-avoid shadow-sm space-y-2">
        <div className="text-[10.5px] font-extrabold uppercase tracking-widest text-teal-800">
          📖 Sesli Okuma Metni — {payload.passageTitle}
        </div>
        <p className="text-lg print:text-base font-semibold leading-[2.2] tracking-[0.02em] text-slate-900">
          {payload.passage.split(' ').map((token, idx) => {
            if (token === '/' || token === '//') {
              return (
                <span
                  key={idx}
                  className={`inline-block mx-1.5 px-1.5 py-0 rounded font-black text-sm ${
                    token === '//' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800'
                  }`}
                >
                  {token}
                </span>
              );
            }
            const isStressed = /^[A-ZÇĞİÖŞÜ]{2,}/.test(token);
            return (
              <span
                key={idx}
                className={isStressed ? 'font-black underline decoration-rose-400 decoration-2 underline-offset-4 text-rose-900 mr-1.5' : 'mr-1.5'}
              >
                {token}
              </span>
            );
          })}
        </p>
      </div>

      {/* Tonlama Ayırt Etme Tablosu */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white overflow-hidden break-inside-avoid shadow-sm">
        <div className="bg-slate-900 text-white px-4 py-2 text-[11px] font-extrabold uppercase tracking-wider">
          🎭 Tonlama Türünü İşaretle (Düz / Soru / Heyecan)
        </div>
        <div className="divide-y divide-slate-200">
          {payload.quizRows.map(([sentence], idx) => (
            <div key={idx} className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs">
              <span className="font-bold text-slate-900">{sentence}</span>
              <div className="flex items-center gap-3 shrink-0 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-slate-300 bg-slate-50">
                  <span className="w-3 h-3 rounded-sm border border-slate-400 bg-white inline-block" /> Düz (.)
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-sky-300 bg-sky-50">
                  <span className="w-3 h-3 rounded-sm border border-sky-500 bg-white inline-block" /> Soru (?)
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-rose-300 bg-rose-50">
                  <span className="w-3 h-3 rounded-sm border border-rose-500 bg-white inline-block" /> Heyecan (!)
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3 Tekrar Okuma Takip Tablosu */}
      {payload.includeReadingTracker && (
        <div className="grid grid-cols-3 gap-2.5 break-inside-avoid">
          {[1, 2, 3].map((round) => (
            <div key={round} className="rounded-xl border-2 border-dashed border-teal-400 bg-teal-50/40 p-2.5 text-center space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-teal-900">
                {round}. Okuma
              </div>
              <div className="text-[11px] font-bold text-slate-700">Süre: _____ sn</div>
              <div className="text-amber-500 tracking-widest text-sm">☆☆☆</div>
            </div>
          ))}
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Duraklara ve vurguya dikkat ettim mi?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Çok Akıcıydı
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 İkinci Okumada Düzeldi
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 Tekrar Deneyeceğim
              </span>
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
