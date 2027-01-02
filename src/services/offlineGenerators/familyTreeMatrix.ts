
import { GeneratorOptions, FamilyTreeMatrixData } from '../../types';

export const generateOfflineFamilyTreeMatrix = async (options: GeneratorOptions): Promise<FamilyTreeMatrixData[]> => {
    const opts = options as Record<string, unknown>;
    const customParams = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
    const worksheetCount = Number(options.worksheetCount ?? 1) || 1;
    const difficulty = String(options.difficulty || 'Orta');
    const familySize = String(options.familySize || customParams.familySize || 'nuclear');
    const clueComplexity = String(options.clueComplexity || customParams.clueComplexity || 'logical');
    const rawEmpty = Number(options.emptyNodesCount ?? customParams.emptyNodesCount ?? 2);
    const emptyNodesCount = Number.isFinite(rawEmpty) && rawEmpty >= 1 ? Math.round(rawEmpty) : 2;

    const baseNodes = [
        { id: 'P1', role: 'Dede', name: 'Mehmet', gender: 'M', generation: 0, isHidden: false },
        { id: 'P2', role: 'Baba', name: 'Ali', gender: 'M', generation: 1, parents: ['P1'], isHidden: false },
        { id: 'P3', role: 'Anne', name: 'Ayşe', gender: 'F', generation: 1, isHidden: false },
        { id: 'P4', role: 'Çocuk', name: 'Deniz', gender: 'F', generation: 2, parents: ['P2', 'P3'], isHidden: false },
    ];
    const extendedNodes = [
        ...baseNodes,
        { id: 'P5', role: 'Anneanne', name: 'Fatma', gender: 'F', generation: 0, isHidden: false },
        { id: 'P6', role: 'Teyze', name: 'Zeynep', gender: 'F', generation: 1, parents: ['P5'], isHidden: false },
    ];
    const pool = familySize === 'extended' ? extendedNodes : baseNodes;
    const hideLimit = Math.min(emptyNodesCount, pool.length - 1);
    const nodes = pool.map((n, idx) => ({
        ...n,
        isHidden: idx >= pool.length - hideLimit,
    }));

    const clues = clueComplexity === 'direct'
        ? [
            "Mehmet, Ali'nin babasıdır.",
            "Ayşe, Ali'nin eşidir.",
            "Deniz, Ali ve Ayşe'nin çocuğudur.",
        ]
        : [
            "Mehmet, en üst kuşakta yer alır ve Ali'nin babasıdır.",
            "Ayşe ile Ali aynı kuşaktadır ve Deniz'in anne-babasıdır.",
            ...(familySize === 'extended' ? ["Fatma, Ayşe ve Zeynep'in annesidir."] : []),
        ];

    return Array.from({ length: worksheetCount }, () => ({
        id: 'family_tree_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        activityType: 'FAMILY_TREE_MATRIX',
        title: "Akrabalık ve Soy Ağacı Matrisi",
        instruction: "İpuçlarını okuyarak soy ağacındaki boş yerleri doldurun.",
        pedagogicalNote: `Soy ağacı matrisi (${difficulty} seviye, ${familySize === 'extended' ? 'geniş aile' : 'çekirdek aile'}, ${hideLimit} boş düğüm, ${clueComplexity} ipucu); aile ilişkilerini çözümleme ve mantıksal çıkarım becerisini güçlendirir.`,
        content: {
            title: "Bizim Aile",
            storyIntro: "Bayram yemeği için herkes toplandı. Kimin nerede olduğunu bulalım.",
            nodes,
            clues,
        },
        settings: {
            difficulty,
            familySize,
            clueComplexity,
            emptyNodesCount: hideLimit,
        }
    } as unknown as FamilyTreeMatrixData));
};
