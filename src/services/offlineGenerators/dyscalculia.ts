import { GeneratorOptions, NumberSenseData, VisualArithmeticData, MathMemoryCardsData, MathMemoryCard, MoneyCountingData, ClockReadingData } from '../../types';
import { getRandomInt, shuffle } from './helpers';

/**
 * Saat Okuma Yerel Üretici (Hızlı Mod)
 */
export const generateOfflineClockReading = async (options: GeneratorOptions): Promise<ClockReadingData[]> => {
    // Moved to clockReading.ts to avoid duplication.
    const { generateOfflineClockReading: realGenerator } = await import('./clockReading');
    return realGenerator(options);
};

export const generateOfflineNumberSense = async (options: GeneratorOptions): Promise<NumberSenseData[]> => {
    const { worksheetCount, difficulty } = options as Record<string, unknown>;
    return Array.from({ length: (worksheetCount as number) ?? 1 }, () => {
        const exercises: NumberSenseData['exercises'] = [];
        const start = getRandomInt(0, 5);
        exercises.push({ type: 'missing', values: [start, start + 1, start + 2, start + 3], target: start + 2, visualType: 'number-line-advanced' });
        return { title: `Sayı Hissi (${difficulty})`, instruction: 'Eksiği bul.', exercises };
    });
};

export const generateOfflineMoneyCounting = async (options: GeneratorOptions): Promise<MoneyCountingData[]> => {
    // Moved to financialMath.ts
    const { generateOfflineMoneyCounting: realGenerator } = await import('./financialMath');
    return realGenerator(options);
};

export const generateOfflineVisualArithmetic = async (options: GeneratorOptions): Promise<VisualArithmeticData[]> => {
    const { worksheetCount } = options as Record<string, unknown>;
    return Array.from({ length: (worksheetCount as number) ?? 1 }, () => ({
        title: 'Görsel Aritmetik',
        instruction: 'İşlemleri tamamla.',
        problems: [{ num1: 5, num2: 3, operator: '+', answer: 8, visualType: 'ten-frame' }]
    }));
};

export const generateOfflineMathMemoryCards = async (options: GeneratorOptions): Promise<MathMemoryCardsData[]> => {
    const customParams = (options.customParams || {}) as Record<string, unknown>;
    const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
    const nested = (options.mathMemoryCards || customParams.mathMemoryCards || optsCustomSettings.mathMemoryCards || {}) as Record<string, unknown>;
    const difficulty = String(options.difficulty ?? customParams.difficulty ?? 'Orta');
    const settings = { ...nested, ...customParams, ...optsCustomSettings };

    const worksheetCount = Number(options.worksheetCount ?? settings.worksheetCount ?? 1);
    const variant = String(options.variant ?? settings.variant ?? 'op-res');
    const _selectedOperations = Array.isArray(options.selectedOperations) ? (options.selectedOperations as string[]) : (Array.isArray(settings.selectedOperations) ? (settings.selectedOperations as string[]) : ['add']);
    const itemCount = Number(options.itemCount ?? settings.itemCount ?? 16);
    const visualStyle = String(options.visualStyle ?? settings.visualStyle ?? 'ten-frame');
    const showNumbers = (options.showNumbers ?? settings.showNumbers) !== false;
    const fastMode = Boolean(options.fastMode ?? settings.fastMode ?? false);

    const pages: MathMemoryCardsData[] = [];
    
    for (let p = 0; p < worksheetCount; p++) {
        const cards: MathMemoryCard[] = [];
        const pairCount = Math.max(4, Math.min(16, Math.floor(itemCount / 2))); // pairs
        
        const usedNumbers = new Set<number>();
        
        for (let i = 0; i < pairCount; i++) {
            let target = getRandomInt(5, 20);
            while(usedNumbers.has(target)) {
                target = getRandomInt(5, 30);
            }
            usedNumbers.add(target);
            
            const pairId = `p${i}`;
            let rightType = 'operation';
            if (variant === 'vis-num') rightType = 'visual';
            else if (variant === 'eq-eq') rightType = 'operation';
            else {
                const types = ['operation', 'visual', 'text'];
                rightType = types[getRandomInt(0, types.length - 1)];
            }
            
            cards.push({ id: `c${i}a`, pairId, type: 'number', content: String(target), numValue: target });
            
            if (rightType === 'operation') {
                const addend = getRandomInt(1, target - 1);
                cards.push({ id: `c${i}b`, pairId, type: 'operation', content: `${addend} + ${target - addend}`, numValue: target });
            } else if (rightType === 'visual') {
                const vTypes = ['ten-frame', 'dice', 'blocks'];
                const chosen = visualStyle !== 'ten-frame' && visualStyle !== 'dice' && visualStyle !== 'blocks' ? vTypes[getRandomInt(0, vTypes.length - 1)] : visualStyle;
                cards.push({ id: `c${i}b`, pairId, type: 'visual', content: '', numValue: target, visualType: chosen });
            } else if (rightType === 'text') {
                const words = ['Sıfır','Bir','İki','Üç','Dört','Beş','Altı','Yedi','Sekiz','Dokuz','On',
                'On Bir','On İki','On Üç','On Dört','On Beş','On Altı','On Yedi','On Sekiz','On Dokuz','Yirmi',
                'Yirmi Bir', 'Yirmi İki', 'Yirmi Üç', 'Yirmi Dört', 'Yirmi Beş', 'Yirmi Altı', 'Yirmi Yedi', 'Yirmi Sekiz', 'Yirmi Dokuz', 'Otuz'];
                cards.push({ id: `c${i}b`, pairId, type: 'text', content: words[target] || String(target), numValue: target });
            }
        }
        
        pages.push({
            title: "Gelişmiş Matematik Hafıza Kartları",
            instruction: "Kartları dış çerçevelerinden kesin. Ters çevirip eşlerini bularak hafıza oyununu oynayın.",
            settings: { showNumbers, difficulty, gridCols: 4, cardCount: cards.length, variant, fastMode },
            cards: shuffle(cards),
            pedagogicalNote: 'Matematik hafıza kartları; sayı-görsel eşleştirme ve çalışma belleği becerisini güçlendirir.'
        });
    }
    return pages;
};
