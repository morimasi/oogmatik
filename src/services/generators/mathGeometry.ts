
import { generateWithSchema } from '../geminiClient.js';
import { GeneratorOptions, ShapeCountingData } from '../../types.js';
import { PEDAGOGICAL_BASE, CLINICAL_DIAGNOSTIC_GUIDE, SHAPE_COUNTING_CORE_GUIDE } from './prompts.js';

export const generateShapeCountingFromAI = async (options: GeneratorOptions): Promise<ShapeCountingData[]> => {
    const {
        difficulty,
        itemCount = 40,
        targetShape = 'triangle',
        variant = 'mixed',
        overlapping = true,
        aestheticMode = 'glassmorphism',
        layout = 'single'
    } = options as Record<string, unknown>;

    const prompt = `
    ${PEDAGOGICAL_BASE}
    ${CLINICAL_DIAGNOSTIC_GUIDE}
    ${SHAPE_COUNTING_CORE_GUIDE}
    
    GÖREV: [ULTRA-PROFESYONEL GÖRSEL TARAMA & FİGÜR-ZEMİN ALGISI TESTİ]
    
    PARAMETRELER:
    - Hedef Şekil: ${targetShape} (Öğrenci bu şekli sayacak).
    - Toplam Nesne Sayısı: ${itemCount} (KESİNLİKLE tam olarak bu sayıda nesne üret).
    - Yerleşim Stili: ${variant === 'mixed' ? 'Kaotik (Chaotic)' : 'Düzenli Izgara (Grid)'}.
    - Üst Üste Binme (Overlapping): ${overlapping ? 'EVET (Maksimum seviyede iç içe geçsinler)' : 'HAYIR'}.
    - Zorluk Seviyesi: ${difficulty}.
    
    STRATEJİ:
    1. [YOĞUNLUK]: Sayfayı TAMAMEN şekillerle doldur. Nesneler birbirine çok yakın ve iç içe (overlapping) olmalıdır.
    2. [HEDEF ADEDİ]: Toplam ${itemCount} nesne içinde tam olarak ${Math.ceil(Number(itemCount) * 0.3)} adet "${targetShape}" üret.
    3. [ÇELDİRİCİLER]: Diğer nesneleri (circle, square, star, hexagon, pentagon, diamond) hedef şekle çok yakın boyut ve renklerde seçerek ayırt etmeyi zorlaştır.
    4. Koordinatlar (15-85) arasında rastgele ama yoğun kümeler oluşturacak şekilde dağıtılmalıdır. Kenarlardan taşmayı önlemek için bu sınırlar KESİN kuraldır.
    5. Birbirinden farklı rotasyon (0-360) ve boyut varyasyonları ekle.
    
    ÇIKTI BİLGİSİ:
    - correctCount: Hedef şeklin tam adedi.
    - searchField: Nesne listesi (x, y, type, color, rotation, size).
    
    [KRİTİK]: Döndürülen JSON, 'pedagogicalNote' isimli öğretmen geri bildirim notunu kesinlikle içermelidir.
    `;

const schema = {
        type: 'ARRAY',
        items: {
            type: 'OBJECT',
            properties: {
                 pedagogicalNote: { type: 'STRING', description: 'Öğretmen için aktivitenin eğitsel amacı ve özel öğrenme güçlüğü olan öğrenciye (Disleksi/DEHB) faydası üzerine pedagojik not' },

                title: { type: 'STRING', description: 'Etkinlik başlığı' },
                instruction: { type: 'STRING', description: 'Öğrenciye yönelik yönerge' },
                correctCount: { type: 'INTEGER', description: 'Hedef şeklin doğru sayısı' },
                settings: {
                    type: 'OBJECT', description: 'Etkinlik ayarları',
                    properties: {
                        difficulty: { type: 'STRING', description: 'Zorluk seviyesi' },
                        itemCount: { type: 'NUMBER', description: 'Toplam nesne sayısı' },
                        targetShape: { type: 'STRING', description: 'Hedef şekil türü' },
                        layout: { type: 'STRING', description: 'Sayfa düzeni' },
                        overlapping: { type: 'BOOLEAN', description: 'Üst üste binme durumu' },
                        aestheticMode: { type: 'STRING', description: 'Estetik stil' }
                    }
                },
                searchField: {
                    type: 'ARRAY', description: 'Nesne listesi',
                    items: {
                        type: 'OBJECT',
                        properties: {
                            id: { type: 'STRING', description: 'Nesne kimliği' },
                            type: { type: 'STRING', description: 'Şekil türü' },
                            color: { type: 'STRING', description: 'Renk kodu (hex)' },
                            rotation: { type: 'NUMBER', description: 'Dönüş açısı (0-360)' },
                            size: { type: 'NUMBER', description: 'Boyut katsayısı (0.5-1.2)' },
                            x: { type: 'NUMBER', description: 'Yatay konum (0-100)' },
                            y: { type: 'NUMBER', description: 'Dikey konum (0-100)' }
                        },
                        required: ['pedagogicalNote', 'type', 'color', 'x', 'y']
                    }
                },
                clinicalMeta: {
                    type: 'OBJECT', description: 'Klinik meta veriler',
                    properties: {
                        figureGroundComplexity: { type: 'NUMBER', description: 'Figür-zemin karmaşıklığı (1-10)' },
                        overlappingRatio: { type: 'NUMBER', description: 'Üst üste binme oranı (0-1)' }
                    }
                }
            },
            required: ['title', 'instruction', 'searchField', 'correctCount']
        }
    };

    const rawResult = await generateWithSchema(prompt, schema);
    let results: unknown[] = Array.isArray(rawResult) ? rawResult : ((rawResult)?.items || (rawResult)?.data || [rawResult]) as unknown[];
    if (!Array.isArray(results)) results = [results];
    
    // Normalize: Ensure targetShape parameter is used (override AI response if needed)
    return results.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object').map((item: Record<string, unknown>) => ({
        ...item,
        settings: {
            ...(((item.settings as Record<string, unknown>) || {}) as Record<string, unknown>),
            difficulty: (item.settings as Record<string, unknown>)?.difficulty as string || difficulty,
            itemCount: (item.settings as Record<string, unknown>)?.itemCount as number || itemCount,
            targetShape: targetShape, // ALWAYS use input parameter value
            layout: (item.settings as Record<string, unknown>)?.layout as string || layout,
            overlapping: (item.settings as Record<string, unknown>)?.overlapping !== undefined ? (item.settings as Record<string, unknown>).overlapping : overlapping,
            aestheticMode: (item.settings as Record<string, unknown>)?.aestheticMode as string || aestheticMode
        }
    })) as unknown as ShapeCountingData[];
};
