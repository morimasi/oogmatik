import React, { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { Search, Sparkles } from 'lucide-react';
import { searchCurriculumItems, type CurriculumSearchDoc } from '../../services/curriculumSearchService';

interface CurriculumCommandPaletteProps {
    onSelectActivity?: (activityId: string, title: string) => void;
}

export const CurriculumCommandPalette: React.FC<CurriculumCommandPaletteProps> = ({
    onSelectActivity,
}) => {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [items, setItems] = useState<CurriculumSearchDoc[]>([]);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setOpen((prev) => !prev);
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, []);

    useEffect(() => {
        if (!open) return;
        let active = true;
        searchCurriculumItems(query, 10)
            .then((res) => {
                if (active) setItems(res);
            })
            .catch(() => {
                if (active) setItems([]);
            });
        return () => {
            active = false;
        };
    }, [query, open]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => setOpen(false)}
        >
            <div
                className="w-full max-w-xl rounded-3xl border border-white/15 bg-slate-900/95 shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <Command shouldFilter={false} className="w-full text-slate-100">
                    <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
                        <Search className="w-4 h-4 text-indigo-400" />
                        <Command.Input
                            value={query}
                            onValueChange={setQuery}
                            placeholder="Aktivite veya kazanım ara (Ctrl+K)..."
                            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 font-['Lexend']"
                        />
                    </div>
                    <Command.List className="max-h-80 overflow-y-auto p-2">
                        <Command.Empty className="py-6 text-center text-xs text-slate-400">
                            Eşleşen aktivite bulunamadı.
                        </Command.Empty>
                        {items.map((item) => (
                            <Command.Item
                                key={item.id}
                                value={item.id}
                                onSelect={() => {
                                    onSelectActivity?.(item.id, item.title);
                                    setOpen(false);
                                }}
                                className="flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer hover:bg-indigo-500/20 text-sm"
                            >
                                <div className="flex items-center gap-2.5">
                                    <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
                                    <div>
                                        <div className="font-medium text-slate-100">{item.title}</div>
                                        {item.description && (
                                            <div className="text-xs text-slate-400 line-clamp-1">
                                                {item.description}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                                    {item.category}
                                </span>
                            </Command.Item>
                        ))}
                    </Command.List>
                </Command>
            </div>
        </div>
    );
};
