
import React from 'react';
import { NumberSenseData } from '../../../types';
import { PedagogicalHeader, NumberLine, TenFrame, Base10Visualizer } from '../common';

export const NumberSenseSheet = ({ data }: { data: NumberSenseData }) => {
    const rawData = data as unknown as Record<string, unknown>;
    const resolvedData = (rawData?.data || rawData) as Record<string, unknown>;
    const content = (resolvedData?.content || rawData?.content || rawData) as Record<string, unknown>;
    const title = (resolvedData.title || rawData.title) as string;
    const instruction = (resolvedData.instruction || rawData.instruction) as string;
    const exercises = (resolvedData.exercises || rawData.exercises || content.exercises || []) as unknown[];
    const settings = (resolvedData.settings || rawData.settings || {}) as Record<string, unknown>;
    const showAnswerKey = Boolean(settings.showAnswerKey ?? resolvedData.showAnswerKey ?? rawData.showAnswerKey ?? false);
    const includeSelfEval = (settings.includeSelfEval ?? resolvedData.includeSelfEval ?? rawData.includeSelfEval ?? true) !== false;
    const answerFor = (ex: Record<string, unknown>): string => {
        const values = Array.isArray(ex.values) ? (ex.values as number[]) : [];
        if (ex.type === 'ordering') return [...values].sort((a, b) => a - b).join(' < ');
        if (ex.type === 'comparison') {
            if (values.length < 2) return '?';
            return values[0] > values[1] ? '>' : values[0] < values[1] ? '<' : '=';
        }
        if (ex.type === 'missing') return String(ex.target ?? '');
        return '?';
    };

    return (
        <div className="flex flex-col font-lexend p-2 bg-white">
            <PedagogicalHeader title={title} instruction={instruction} data={resolvedData as never} />
            <div className="space-y-12 mt-10 print:mt-3">
                {(exercises as Record<string, unknown>[]).map((ex: Record<string, unknown>, i: number) => {
                    const values = Array.isArray(ex.values) ? (ex.values as number[]) : [];
                    return (
                    <div key={i} className="p-10 print:p-3 print:p-4 print:p-1 border-[3px] border-zinc-900 rounded-[3rem] break-inside-avoid group">
                        {ex.type === 'missing' && <NumberLine start={values[0]} end={values[values.length - 1]} step={(ex.step as number) || 1} missing={[ex.target as number]} />}
                        {ex.type === 'comparison' && (
                            <div className="flex items-center justify-around py-4 print:py-1">
                                {ex.visualType === 'ten-frame' ? <TenFrame count={values[0]} /> : <Base10Visualizer number={values[0]} className="scale-75" />}
                                <div className="w-16 h-16 rounded-2xl border-4 border-indigo-600 flex items-center justify-center text-indigo-600 font-black text-4xl shadow-xl bg-white rotate-3">?</div>
                                {ex.visualType === 'ten-frame' ? <TenFrame count={values[1]} /> : <Base10Visualizer number={values[1]} className="scale-75" />}
                            </div>
                        )}
                        {ex.type === 'ordering' && (
                            <div>
                                <div className="text-center text-base font-black text-zinc-800 mb-5">
                                    Sayıları küçükten büyüğe sırala.
                                </div>
                                <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
                                    {values.map((value, vIdx) => (
                                        <span key={vIdx} className="min-w-16 px-4 py-2 rounded-2xl border-2 border-indigo-500 bg-indigo-50 text-indigo-800 text-2xl font-black text-center">
                                            {value}
                                        </span>
                                    ))}
                                </div>
                                <div className="flex flex-wrap items-center justify-center gap-2">
                                    {values.map((_, vIdx) => (
                                        <React.Fragment key={vIdx}>
                                            <span className="w-16 h-12 rounded-xl border-2 border-dashed border-zinc-500 inline-block" />
                                            {vIdx < values.length - 1 && <span className="text-zinc-500 font-black">&lt;</span>}
                                        </React.Fragment>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                    );
                })}
            </div>

            {(showAnswerKey || includeSelfEval) && (
                <div className="mt-6 space-y-3 break-inside-avoid">
                    {showAnswerKey && (
                        <div className="rounded-xl border-2 border-indigo-300 bg-indigo-50 p-3">
                            <h3 className="text-[11px] font-black uppercase tracking-widest text-indigo-800 mb-2">Cevap Anahtarı</h3>
                            <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] font-semibold text-indigo-900">
                                {(exercises as Record<string, unknown>[]).map((ex, i) => (
                                    <span key={i}>{i + 1}) {answerFor(ex)}</span>
                                ))}
                            </div>
                        </div>
                    )}
                    {includeSelfEval && (
                        <div className="rounded-xl border-2 border-slate-300 bg-white p-3">
                            <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-600 mb-2">Öz Değerlendirme</h3>
                            <div className="flex flex-wrap gap-4 text-[11px] font-semibold text-slate-700">
                                {['Kolay geldi', 'Biraz zorlandım', 'Daha çok pratik istiyorum'].map((label) => (
                                    <span key={label} className="flex items-center gap-1.5">
                                        <span className="w-3.5 h-3.5 rounded border-2 border-slate-400 inline-block" />
                                        {label}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
