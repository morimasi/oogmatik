import React from 'react';
import { useReadingStore } from '../../../store/useReadingStore';

export const ContentPanel = () => {
    const { layout, selectedId, updateComponent } = useReadingStore();

    const selectedItem = layout.find((item: Record<string, unknown>) => item.instanceId === selectedId);

    if (!selectedItem) {
        return (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center text-zinc-700 mb-4 border border-zinc-800">
                    <i className="fa-solid fa-align-left text-2xl"></i>
                </div>
                <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Bileşen Seçilmedi</p>
                <p className="text-[10px] text-zinc-600 mt-2 italic">İçeriğini düzenlemek istediğiniz bloğa tıklayın.</p>
            </div>
        );
    }

    const data = (selectedItem.specificData || {}) as Record<string, unknown>;
    const sd = data as { title?: string; subtitle?: string; text?: string; words?: Array<{ word: string; definition: string }>; imageUrl?: string; answers?: Array<{ text: string; correct: boolean }>; value?: string; questions?: Array<{ type?: string; question?: string; text?: string }>; puzzle?: { question?: string; text?: string; hint?: string } };

    const updateData = (updates: Record<string, unknown>) => {
        updateComponent(selectedItem.instanceId, {
                specificData: { ...sd, ...updates }
        }, true);
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-500 border border-emerald-500/20">
                    <i className="fa-solid fa-pen-to-square text-xs"></i>
                </div>
                <h3 className="text-xs font-black uppercase tracking-widest text-white">İçerik Düzenleme</h3>
            </div>

            {selectedItem.id === 'header' && (
                <div className="space-y-4">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-[9px] font-bold text-zinc-500 uppercase px-1">Başlık</label>
                        <input
                            type="text"
                            value={sd.title || ''}
                            onChange={(e) => updateData({ title: e.target.value })}
                            className="bg-zinc-900 border border-zinc-700/50 rounded-xl p-2.5 text-xs text-white"
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-[9px] font-bold text-zinc-500 uppercase px-1">Alt Başlık</label>
                        <input
                            type="text"
                            value={sd.subtitle || ''}
                            onChange={(e) => updateData({ subtitle: e.target.value })}
                            className="bg-zinc-900 border border-zinc-700/50 rounded-xl p-2.5 text-xs text-white"
                        />
                    </div>
                </div>
            )}

            {selectedItem.id === 'story_block' && (
                <div className="space-y-4">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-[9px] font-bold text-zinc-500 uppercase px-1">Hikaye Metni</label>
                        <textarea
                            value={sd.text || ''}
                            onChange={(e) => updateData({ text: e.target.value })}
                            rows={15}
                            className="bg-zinc-900 border border-zinc-700/50 rounded-xl p-3 text-xs text-white resize-none custom-scrollbar"
                        />
                    </div>
                </div>
            )}

            {selectedItem.id === 'vocabulary' && (
                <div className="space-y-4">
                    <label className="text-[9px] font-bold text-zinc-500 uppercase px-1">Kelimeler</label>
                    {(sd.words || []).map((v: { word: string; definition: string }, i: number) => (
                        <div key={i} className="flex flex-col gap-2 p-3 bg-zinc-900 border border-zinc-700/50 rounded-xl">
                            <input
                                type="text"
                                value={v.word}
                                onChange={(e) => {
                                    const newWords = [...sd.words!];
                                    newWords[i] = { ...newWords[i], word: e.target.value };
                                    updateData({ words: newWords });
                                }}
                                className="bg-black/50 border border-transparent rounded-lg p-2 text-xs text-white"
                                placeholder="Kelime"
                            />
                            <textarea
                                value={v.definition}
                                onChange={(e) => {
                                    const newWords = [...sd.words!];
                                    newWords[i] = { ...newWords[i], definition: e.target.value };
                                    updateData({ words: newWords });
                                }}
                                className="bg-black/50 border border-transparent rounded-lg p-2 text-xs text-zinc-300 resize-none h-16"
                                placeholder="Anlamı"
                            />
                        </div>
                    ))}
                </div>
            )}

            {(selectedItem.id === '5n1k' || selectedItem.id === 'questions' || selectedItem.id === 'questions_test') && (
                <div className="space-y-4">
                    <label className="text-[9px] font-bold text-zinc-500 uppercase px-1">Sorular</label>
                    {(sd.questions || []).map((q: Record<string, unknown>, i: number) => (
                        <div key={i} className="flex flex-col gap-2 p-3 bg-zinc-900 border border-zinc-700/50 rounded-xl">
                            {selectedItem.id === '5n1k' && (
                                <select
                                    value={q.type as string}
                                    onChange={(e) => {
                                        const newQ = [...sd.questions!];
                                        newQ[i] = { ...newQ[i], type: e.target.value };
                                        updateData({ questions: newQ });
                                    }}
                                    className="bg-black/50 border border-transparent rounded-lg p-1.5 text-xs text-white mb-1"
                                >
                                    <option value="who">KİM?</option>
                                    <option value="where">NEREDE?</option>
                                    <option value="when">NE ZAMAN?</option>
                                    <option value="what">NE?</option>
                                    <option value="why">NEDEN?</option>
                                    <option value="how">NASIL?</option>
                                </select>
                            )}
                            <textarea
                                value={(q.question as string) || (q.text as string) || ''}
                                onChange={(e) => {
                                    const newQ = [...sd.questions!];
                                    newQ[i] = { ...newQ[i], question: e.target.value, text: e.target.value };
                                    updateData({ questions: newQ });
                                }}
                                className="bg-black/50 border border-transparent rounded-lg p-2 text-xs text-zinc-300 resize-none h-16"
                                placeholder="Soru metni"
                            />
                        </div>
                    ))}
                </div>
            )}

            {selectedItem.id === 'logic_problem' && (
                <div className="space-y-4">
                    <label className="text-[9px] font-bold text-zinc-500 uppercase px-1">Mantık Sorusu</label>
                    <textarea
                        value={sd.puzzle?.question || sd.puzzle?.text || ''}
                        onChange={(e) => {
                            updateData({ puzzle: { ...sd.puzzle, question: e.target.value, text: e.target.value } });
                        }}
                        className="bg-zinc-900 border border-zinc-700/50 rounded-xl p-3 text-xs text-white resize-none custom-scrollbar h-24"
                        placeholder="Soru metni"
                    />
                    <input
                        type="text"
                        value={sd.puzzle?.hint || ''}
                        onChange={(e) => {
                            updateData({ puzzle: { ...sd.puzzle, hint: e.target.value } });
                        }}
                        className="bg-zinc-900 border border-zinc-700/50 rounded-xl p-2.5 text-xs text-white w-full"
                        placeholder="İpucu"
                    />
                </div>
            )}

            {/* Default basic editor for unsupported types or adding a simple text prop */}
            {!['header', 'story_block', 'vocabulary', '5n1k', 'questions', 'questions_test', 'logic_problem'].includes(selectedItem.id) && (
                <div className="p-4 bg-zinc-900 border border-zinc-700/50 rounded-xl">
                    <p className="text-xs text-zinc-400 italic">Bu bileşen için özel içerik düzenleyicisi bulunmuyor veya içerik metni yok.</p>
                </div>
            )}
        </div>
    );
};