/**
 * Offline Generator for QUEUE ORDERING (Sıralama / Sıra Alma Becerisi)
 * Ayarları eksiksiz dinler: mekân, zorluk, soru sayısı, kuyruk boyutu, tema, görsel ipuçları.
 */

import { GeneratorOptions } from '../../../types.js';
import { shuffle } from '../helpers';

export interface QueueOrderingProblem {
    id: string;
    locationId: string;
    locationName: string;
    totalPeople: number;
    people: Array<{
        id: string;
        name: string;
        position: number;
        icon: string;
        clue?: string;
    }>;
    questionPerson: string;
    questionText: string;
    answer: number;
    answerText: string;
    options: string[];
    scenario: string;
    difficulty: 'easy' | 'medium' | 'hard';
    clueType: 'front' | 'behind' | 'middle' | 'from_end';
}

export interface QueueOrderingSheetData {
    title: string;
    instruction: string;
    locationType: string;
    difficulty: 'easy' | 'medium' | 'hard';
    problemCount: number;
    maxQueueSize: number;
    minQueueSize: number;
    settings: {
        showScenario: boolean;
        showVisualClues: boolean;
        showPositionNumbers: boolean;
        theme: string;
    };
    problems: QueueOrderingProblem[];
    pedagogicalNote?: string;
}

export const generateOfflineQueueOrdering = async (options: GeneratorOptions): Promise<QueueOrderingSheetData> => {
    const customParams = (options.customParams || {}) as Record<string, unknown>;
    const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
    const nested = (options.queueOrdering || customParams.queueOrdering || optsCustomSettings.queueOrdering || {}) as Record<string, unknown>;
    const sources: Record<string, unknown>[] = [customParams, options as Record<string, unknown>, optsCustomSettings, nested];
    const pick = <T,>(key: string, fallback: T): T => {
        for (const src of sources) {
            const val = src[key];
            if (val !== undefined && val !== null && val !== '') return val as T;
        }
        return fallback;
    };

    const locationType = String(pick('locationType', 'school'));
    const maxQueueSize = Math.max(5, Math.min(12, Number(pick('maxQueueSize', 10)) || 10));
    const minQueueSize = Math.max(3, Math.min(maxQueueSize, Number(pick('minQueueSize', 5)) || 5));
    const problemCount = Math.max(1, Math.min(12, Number(pick('problemCount', pick('itemCount', 4))) || 4));
    const rawDifficulty = String(pick('difficulty', 'medium')).toLocaleLowerCase('tr-TR');
    const difficultyLevel: 'easy' | 'medium' | 'hard' =
        rawDifficulty === 'easy' || rawDifficulty === 'kolay' || rawDifficulty === 'başlangıç' || rawDifficulty === 'baslangic'
            ? 'easy'
            : rawDifficulty === 'hard' || rawDifficulty === 'zor' || rawDifficulty === 'uzman'
                ? 'hard'
                : 'medium';

    const locationScenarios: Record<string, { name: string; icon: string }[]> = {
        school: [
            { name: 'Okul Kantini', icon: '🥪' },
            { name: 'Yemekhane Kuyruğu', icon: '🍽️' },
            { name: 'Kütüphane Odası', icon: '📚' },
        ],
        bus: [
            { name: 'Otobüs Durağı', icon: '🚌' },
            { name: 'Metro Turnikesi', icon: '🚇' },
            { name: 'Tramvay Kapısı', icon: '🚊' },
        ],
        market: [
            { name: 'Süpermarket Kasası', icon: '🛒' },
            { name: 'Taze Fırın Sırası', icon: '🍞' },
            { name: 'Dondurmacı Kuyruğu', icon: '🍦' },
        ],
        amusement: [
            { name: 'Dönme Dolap Sırası', icon: '🎡' },
            { name: 'Hızlı Tren Kuyruğu', icon: '🎢' },
            { name: 'Bilet Gişesi', icon: '🎟️' },
        ]
    };

    const locations = locationScenarios[locationType] || locationScenarios.school;

    const namePool = ['Ömer', 'Nihanur', 'Tarık', 'Ertuğrul', 'Kayra', 'Mete', 'Kerem', 'Yunus', 'Elif', 'Ahmet', 'Zeynep', 'Mehmet', 'Ayşe', 'Fatma', 'Ali', 'Can', 'Efe', 'Deniz', 'Selin', 'Melis'];
    const iconsPool = ['👦', '👧', '🧑', '👨', '👩', '🧒'];

    const problems: QueueOrderingProblem[] = [];

    for (let i = 0; i < problemCount; i++) {
        const location = locations[i % locations.length];
        const totalPeople = Math.floor(Math.random() * (maxQueueSize - minQueueSize + 1)) + minQueueSize;
        const currentNames = shuffle([...namePool]).slice(0, 4);
        const p1 = currentNames[0];
        const p2 = currentNames[1];
        const targetPerson = currentNames[2];

        let pos1 = 1;
        let pos2 = 2;
        let targetPos = 3;
        let scenario = '';
        let questionText = '';
        let answerText = '';
        let clueType: QueueOrderingProblem['clueType'] = 'front';

        if (difficultyLevel === 'easy') {
            pos1 = Math.floor(Math.random() * (totalPeople - 2)) + 2; // 2 .. totalPeople-1
            const isBehind = pos1 < totalPeople ? Math.random() > 0.5 : false;
            targetPos = isBehind ? pos1 + 1 : pos1 - 1;

            scenario = `${location.name}'nde ${totalPeople} kişilik bir kuyruk var. ${p1} sıranın baştan ${pos1}. kişisidir. ${targetPerson} ise ${p1}'nin hemen ${isBehind ? 'arkasındadır' : 'önündedir'}.`;
            questionText = `${targetPerson} sıranın baştan kaçıncı kişisidir?`;
            answerText = `Baştan ${targetPos}. sıra`;
            clueType = isBehind ? 'behind' : 'front';
        } else if (difficultyLevel === 'medium') {
            const isFromEnd = Math.random() > 0.5;
            if (isFromEnd) {
                const posFromEnd = Math.floor(Math.random() * (totalPeople - 2)) + 1; // 1 .. totalPeople-2
                targetPos = totalPeople - posFromEnd + 1;

                scenario = `${location.name}'nde toplam ${totalPeople} kişi kuyrukta beklemektedir. ${targetPerson} sıranın sondan ${posFromEnd}. kişisidir.`;
                questionText = `${targetPerson} sıranın baştan kaçıncı kişisidir?`;
                answerText = `Baştan ${targetPos}. sıra`;
                clueType = 'from_end';
            } else {
                pos1 = Math.floor(Math.random() * Math.max(1, totalPeople - 4)) + 2;
                pos2 = Math.min(pos1 + 2, totalPeople);
                targetPos = pos1 + 1;

                scenario = `${location.name}'nde ${totalPeople} kişi var. ${p1} baştan ${pos1}., ${p2} ise baştan ${pos2}. sıradadır. ${targetPerson} tam bu iki kişinin ortasındadır.`;
                questionText = `${targetPerson} sıranın baştan kaçıncı kişisidir?`;
                answerText = `Baştan ${targetPos}. sıra`;
                clueType = 'middle';
            }
        } else {
            // Hard: Zincirleme ipuçları; tüm cevaplar 1..totalPeople aralığında kalır.
            const span = Math.max(1, totalPeople - 4);
            pos1 = Math.floor(Math.random() * span) + 2; // 2 .. totalPeople-3 (veya totalPeople-3)
            pos2 = Math.min(pos1 + 2, totalPeople);
            const canGoAfter = pos2 < totalPeople;
            const isAfterP2 = canGoAfter ? Math.random() > 0.5 : false;
            targetPos = isAfterP2 ? pos2 + 1 : pos1 + 1;

            scenario = `${location.name}'nde ${totalPeople} kişi sıra beklemektedir. ${p1} baştan ${pos1}. sıradadır. ${p2}, ${p1}'in 2 kişi arkasındadır. ${targetPerson} ise ${p2}'nin hemen ${isAfterP2 ? 'arkasındadır' : 'önündedir'}.`;
            questionText = `${targetPerson} sıranın baştan kaçıncı kişisidir?`;
            answerText = `Baştan ${targetPos}. sıra`;
            clueType = isAfterP2 ? 'behind' : 'front';
        }

        // Emniyet: cevap her zaman kuyruk sınırları içinde olsun
        if (targetPos < 1) targetPos = 1;
        if (targetPos > totalPeople) targetPos = totalPeople;

        // 4 benzersiz seçenek (doğru cevap dahil, tümü 1..totalPeople aralığında)
        const optionsSet = new Set<number>([targetPos]);
        let guard = 0;
        while (optionsSet.size < 4 && guard < 200) {
            guard++;
            const wrongOpt = Math.floor(Math.random() * totalPeople) + 1;
            if (wrongOpt !== targetPos) optionsSet.add(wrongOpt);
        }
        let fill = 1;
        while (optionsSet.size < 4 && fill <= totalPeople) {
            optionsSet.add(fill);
            fill++;
        }
        const sortedOptions = Array.from(optionsSet).sort((a, b) => a - b).map(n => `Baştan ${n}. sıra`);

        problems.push({
            id: `q-${i + 1}`,
            locationId: locationType,
            locationName: location.name,
            totalPeople,
            people: [
                { id: `p1`, name: p1, position: pos1, icon: iconsPool[i % iconsPool.length] },
                { id: `p2`, name: targetPerson, position: targetPos, icon: iconsPool[(i + 1) % iconsPool.length] }
            ],
            questionPerson: targetPerson,
            questionText,
            answer: targetPos,
            answerText,
            options: sortedOptions,
            scenario,
            difficulty: difficultyLevel,
            clueType
        });
    }

    return {
        title: `Sıra Alma & Mantıksal Sıralama Becerisi`,
        instruction: 'Sorulardaki yön ipuçlarını (önce, sonra, baştan, sondan) takip ederek doğru sırayı bulun.',
        locationType,
        difficulty: difficultyLevel,
        problemCount: problems.length,
        maxQueueSize,
        minQueueSize,
        settings: {
            showScenario: pick<boolean>('showScenario', true) !== false,
            showVisualClues: pick<boolean>('showVisualClues', true) !== false,
            showPositionNumbers: pick<boolean>('showPositionNumbers', true) !== false,
            theme: String(pick('theme', 'indigo')),
        },
        problems,
        pedagogicalNote: 'Sıra alma; yön ve konum ipuçlarını izleyerek mantıksal sıralama becerisini güçlendirir.',
    };
};
