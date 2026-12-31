
import React from 'react';
import { PedagogicalHeader } from '../common';
import type { BaseActivityData } from '../../../types';
import { EditableText } from '../../Editable';

export const EstimationSheet = ({ data }: { data: Record<string, unknown> }) => {
    const rawData = data;
    const resolvedData = (rawData?.data || rawData) as Record<string, unknown>;
    const content = (resolvedData?.content || rawData?.content || rawData) as Record<string, unknown>;
    const title = (resolvedData.title || rawData.title) as string;
    const instruction = (resolvedData.instruction || rawData.instruction) as string;
    const items = (resolvedData.items || rawData.items || content?.items || []) as Record<string, unknown>[];

    return (
        <div className="font-lexend p-2">
            <PedagogicalHeader title={title} instruction={instruction} data={resolvedData as unknown as BaseActivityData} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 print:gap-2 print:gap-3 print:p-3 mt-10 print:mt-3">
                {(items || []).map((item: Record<string, unknown>, idx: number) => (
                    <div key={idx} className="flex flex-col items-center gap-8 print:gap-2 print:gap-3 print:p-3 p-10 print:p-3 print:p-4 print:p-1 bg-white border-[3px] border-zinc-900 rounded-[3rem] shadow-sm break-inside-avoid group hover:border-indigo-50 transition-all">
                        <div className="w-56 h-56 border-[6px] border-zinc-100 rounded-full bg-zinc-50 relative overflow-hidden shadow-inner flex items-center justify-center">
                            <div className="absolute inset-0 flex flex-wrap content-center justify-center gap-3 p-6 print:p-2">
                                {Array.from({ length: item.count as number }).map((_, i) => <div key={i} className="w-4 h-4 bg-indigo-500 rounded-full shadow-md transform hover:scale-125 transition-transform"></div>)}
                            </div>
                        </div>
                        <div className="w-full text-center">
                            <p className="text-sm font-black text-zinc-400 uppercase tracking-widest mb-6 print:mb-2">Tahminin Hangisi?</p>
                            <div className="flex justify-center gap-4 print:gap-1">
                                {(item.options as string[]).map((opt: string, i: number) => (
                                    <div key={i} className="w-16 h-16 rounded-2xl border-[3px] border-zinc-900 hover:bg-zinc-900 hover:text-white font-black text-2xl text-zinc-900 transition-all flex items-center justify-center cursor-pointer shadow-md">
                                        <EditableText value={opt} tag="span" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
