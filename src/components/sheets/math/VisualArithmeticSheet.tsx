
import React from 'react';
import { VisualArithmeticData } from '../../../types';
import { PedagogicalHeader, TenFrame, Domino, Base10Visualizer, NumberBond } from '../common';

export const VisualArithmeticSheet = ({ data }: { data: VisualArithmeticData }) => {
    const rawData = data as unknown as Record<string, unknown>;
    const resolvedData = (rawData?.data || rawData) as Record<string, unknown>;
    const content = (resolvedData?.content || rawData?.content || rawData) as Record<string, unknown>;
    const title = (resolvedData.title || rawData.title) as string;
    const instruction = (resolvedData.instruction || rawData.instruction) as string;
    const problems = (resolvedData.problems || rawData.problems || content.problems || []) as Record<string, unknown>[];

    return (
        <div className="flex flex-col font-lexend p-2">
            <PedagogicalHeader title={title} instruction={instruction} data={resolvedData as never} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 print:gap-2 print:gap-3 print:p-3 mt-10 print:mt-3 content-start flex-1">
                {problems.map((prob: Record<string, unknown>, i: number) => {
                    const visual = (prob.visualType as string) || 'objects';
                    return (
                        <div key={i} className="p-8 print:p-2 print:p-3 border-[3px] border-zinc-900 rounded-[3rem] bg-white shadow-sm flex flex-col gap-6 print:gap-2 break-inside-avoid group hover:border-indigo-50 transition-all">
                            <div className="flex items-center justify-around">
                                {visual === 'ten-frame' && <TenFrame count={(prob.num1 as number)} />}
                                {visual === 'dice' && <Domino count={(prob.num1 as number)} />}
                                {visual === 'blocks' && <Base10Visualizer number={(prob.num1 as number)} className="scale-75" />}
                                {visual === 'number-bond' && (
                                    <NumberBond
                                        whole={(prob.operator as string) === '+' ? (prob.answer as number) : (prob.num1 as number)}
                                        part1={(prob.operator as string) === '+' ? (prob.num1 as number) : (prob.num2 as number)}
                                        part2={(prob.operator as string) === '+' ? (prob.num2 as number) : (prob.answer as number)}
                                        isAddition={(prob.operator as string) === '+'}
                                    />
                                )}
                                {visual !== 'number-bond' && <span className="text-4xl font-black text-zinc-300">{(prob.operator as string)}</span>}
                                {visual !== 'number-bond' && (
                                    <>
                                        {visual === 'ten-frame' && <TenFrame count={(prob.num2 as number)} />}
                                        {visual === 'dice' && <Domino count={(prob.num2 as number)} />}
                                        {visual === 'blocks' && <Base10Visualizer number={(prob.num2 as number)} className="scale-75" />}
                                    </>
                                )}
                            </div>
                            <div className="h-16 w-full border-2 border-zinc-200 border-dashed rounded-2xl bg-zinc-50/50 flex items-center justify-center text-zinc-200 font-black text-2xl uppercase tracking-widest italic">Çözüm Alanı</div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
