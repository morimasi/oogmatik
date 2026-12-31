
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

    return (
        <div className="flex flex-col font-lexend p-2 bg-white">
            <PedagogicalHeader title={title} instruction={instruction} data={resolvedData as never} />
            <div className="space-y-12 mt-10 print:mt-3">
                {(exercises as Record<string, unknown>[]).map((ex: Record<string, unknown>, i: number) => (
                    <div key={i} className="p-10 print:p-3 print:p-4 print:p-1 border-[3px] border-zinc-900 rounded-[3rem] break-inside-avoid group">
                        {ex.type === 'missing' && <NumberLine start={(ex.values as number[])[0]} end={(ex.values as number[])[(ex.values as number[]).length - 1]} step={(ex.step as number) || 1} missing={[ex.target as number]} />}
                        {ex.type === 'comparison' && (
                            <div className="flex items-center justify-around py-4 print:py-1">
                                {ex.visualType === 'ten-frame' ? <TenFrame count={(ex.values as number[])[0]} /> : <Base10Visualizer number={(ex.values as number[])[0]} className="scale-75" />}
                                <div className="w-16 h-16 rounded-2xl border-4 border-indigo-600 flex items-center justify-center text-indigo-600 font-black text-4xl shadow-xl bg-white rotate-3">?</div>
                                {ex.visualType === 'ten-frame' ? <TenFrame count={(ex.values as number[])[1]} /> : <Base10Visualizer number={(ex.values as number[])[1]} className="scale-75" />}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};
