import { generateCreativeMultimodal } from '../geminiClient';
import { GeneratorOptions, FinancialMarketData } from '../../types';

export const generateFinancialMarketCalculatorFromAI = async (options: GeneratorOptions): Promise<FinancialMarketData> => {
    const opts = options as Record<string, unknown>;
    const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
    const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
    const nested = (opts.financialMarket && typeof opts.financialMarket === 'object' ? opts.financialMarket : {}) as Record<string, unknown>;
    // Öncelik: customParams > options (üst düzey) > customSettings > nested
    const pick = <T,>(key: string, fallback: T): T => {
        const sources: Record<string, unknown>[] = [cp, opts, legacy, nested];
        for (const src of sources) {
            const val = src[key];
            if (val !== undefined && val !== null && val !== '') return val as T;
        }
        return fallback;
    };
    const difficulty = String(pick('difficulty', 'Orta'));
    const currency = String(pick('currency', 'TRY'));
    const useCents = Boolean(pick('useCents', false));
    const budgetLimit = Number(pick('budgetLimit', 100)) || 100;
    const cartSize = Number(pick('cartSize', 2)) || 2;
    const taskCount = Number(pick('taskCount', pick('itemCount', 4))) || 4; // Kaç farklı alışveriş görevi olacak
    const marketTheme = String(pick('marketTheme', 'grocery'));
    const enableDiscounts = Boolean(pick('enableDiscounts', false));
    const showAnswerKey = Boolean(pick('showAnswerKey', false));
    const includeSelfEval = pick<boolean>('includeSelfEval', true) !== false;
    const student = options.studentContext;

    let currencySymbol = '₺';
    if (currency === 'USD') currencySymbol = '$';
    if (currency === 'EUR') currencySymbol = '€';

    let mathRulesInstruction = `Fiyatlar SADECE TAM SAYI olmalıdır (Örn: 5 ${currencySymbol}, 12 ${currencySymbol}). Kuruşlu veya ondalıklı ifadeler KESİNLİKLE KULLANMA.`;
    if (useCents) {
        mathRulesInstruction = `Fiyatlar ONDALIKLI SAYI (Kuruş/Cent) OLABİLİR (Örn: 5.50 ${currencySymbol}, 12.75 ${currencySymbol}). Matematiksel toplama çıkarma hesapları ONDALIKLARI desteklemelidir.`;
    }

    let studentInstruction = '';
    if (student) {
        studentInstruction = `Öğrenci Profili: ${student.age} yaşında, ${student.grade} sınıf. Öğrencinin yaşına uygun ve eğlenceli dükkan konseptleri (Kitapçı, Oyuncakçı, Bakkal vs) seç.`;
    }

    const prompt = `
Sen diskalkulisi (matematik öğrenme güçlüğü) olan çocuklara alışveriş, bütçe yönetimi ve para üstü(change) konularını öğreten bir yapay zekasın.
Görev: ${budgetLimit} ${currencySymbol} bütçe limitine ve verilen yönergelere uyarak eğlenceli bir "Pazar Yeri/Dükkan" simülasyonu üret.

PARAMETRELER:
- Zorluk: ${difficulty}
- Market Teması: ${marketTheme}
- İndirim Görevleri: ${enableDiscounts ? 'Açık (%10-%25 indirim soruları ekle)' : 'Kapalı'}
- Para Birimi: ${currencySymbol}
- Bütçe Limiti (Öğrencinin Başlangıç Parası): ${budgetLimit} ${currencySymbol}
- Görev (Task) Sayısı: Tam Olarak ${taskCount} Adet
- Her Görevdeki Sepet Büyüklüğü: ${cartSize} farklı ürün
- Matematik Kuralı: ${mathRulesInstruction}
${studentInstruction}

Görev Tanımı:
1. Eğlenceli bir mağaza (shopName) uydur (Örn: "Uzay Market", "Kitap Kurdu Kırtasiye").
2. "shelves" dizisinde markette satılan EN AZ 6-8 çeşit DİNAMİK ÜRÜN oluştur. 
   Ürün isimleri (name), fiyatları (price) tanımla. İkon olarak fontawesome class ver (örn: "fa-solid fa-apple-whole", "fa-solid fa-car").
3. "tasks" dizisinde çocuğun yapması gereken ALIŞVERİŞ GÖREVLERİNİ (instruction) ve sepetlerini üret.
   Ayrıca matematiksel 'beklenen_toplam_Tutar' (expectedTotal) ve 'beklenen_paraUstu' (expectedChange) değerlerini doğru hesaplayarak JSON'a KENDİN EKLE. 
4. Öğrencinin başlangıç "walletBalance" değerini ${budgetLimit} civarı (fakat sepetin toplamından BÜYÜK veya ona EŞİT) mantıklı bir sayı olarak ver. (Para üstü hesaplanabilmeli, bakiye eksiye düşmemeli).

UYARI:
- JSON üreteceksin, başka text YAZMA!
- ExpectedTotal = Sepetteki ürünlerin fiyatı * quantity (adedi) toplamı.
- ExpectedChange = walletBalance - expectedTotal. (Bunlar ondalıklıysa double formatta yaz, örn: 15.25. Para üstü negatif OLAMAZ!)

JSON Şablonu:
{
    "id": "market_puzzle",
    "activityType": "FINANCIAL_MARKET_CALCULATOR",
    "title": "Alışveriş Zamanı",
    "settings": {
        "difficulty": "${difficulty}",
        "currency": "${currency}",
        "useCents": ${useCents},
        "budgetLimit": ${budgetLimit}
    },
    "content": {
        "title": "Markete Gidiyoruz",
        "shopName": "Neşeli Bakkal",
        "walletBalance": ${budgetLimit},
        "shelves": [
            { "id": "U1", "name": "Elma", "price": 5${useCents ? '.50' : ''}, "category": "food", "icon": "fa-solid fa-apple-whole" },
            { "id": "U2", "name": "Süt", "price": 12, "category": "food", "icon": "fa-solid fa-bottle-droplet" }
        ],
        "tasks": [
            {
                "id": "T1",
                "instruction": "2 tane elma ve 1 şişe süt alırsan toplam ne kadar ödersin? Bakkala paranı verirsen, sana ne kadar para üstü kalır?",
                "cart": [
                    { "itemId": "U1", "quantity": 2 },
                    { "itemId": "U2", "quantity": 1 }
                ],
                "expectedTotal": 23, 
                "expectedChange": ${budgetLimit - 23} 
            }
        ]
    }
}
`;

    const parsedData = await generateCreativeMultimodal({
        prompt: prompt,
        temperature: 0.7,
    }) as Record<string, unknown>;

    return {
        ...parsedData,
        settings: {
            ...((parsedData?.settings as Record<string, unknown>) || {}),
            difficulty,
            currency,
            useCents,
            budgetLimit,
            taskCount,
            cartSize,
            marketTheme,
            enableDiscounts,
            showAnswerKey,
            includeSelfEval,
        },
    } as unknown as FinancialMarketData;
};
