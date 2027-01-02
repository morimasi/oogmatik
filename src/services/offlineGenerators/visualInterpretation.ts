import { GeneratorOptions, WorksheetData } from '../../types';
import { getRandomInt } from './helpers';

const VISUAL_SCENES = [
    {
        title: "RESİM YORUMLAMA",
        instruction: "Aşağıdaki cümleleri resme göre okuyup cevapla. Cümle Doğruysa (D) yanlışsa (Y) harfi koy.",
        imagePrompt: "A high-quality, cinematic style illustration of a family picnic in a lush green park. Golden hour lighting. A red and white checkered blanket, a basket with purple grapes and a sourdough loaf. Two children in blue and yellow shirts playing with a lime green frisbee. In the background, a small pond with three white ducks and a weeping willow tree.",
        alt: "Parkta güneşli bir günde piknik yapan aile ve göletteki ördekler.",
        questions: [
            { text: "Aile kırmızı-beyaz kareli bir örtü üzerinde piknik yapıyor.", type: "true_false", answer: "D" },
            { text: "Sepetin içinde kırmızı elmalar var.", type: "true_false", answer: "Y" },
            { text: "Çocuklardan biri sarı gömlek giymiş.", type: "true_false", answer: "D" },
            { text: "Gölette dört tane beyaz göçmen kuş yüzüyor.", type: "true_false", answer: "Y" },
            { text: "Geri planda yeşil yapraklı salkım söğüt ağacı var.", type: "true_false", answer: "D" },
            { text: "Çocuklar mavi renkli bir topla oynuyorlar.", type: "true_false", answer: "Y" },
            { text: "Çocukların oynadığı oyuncak canlı yeşil renktedir.", type: "true_false", answer: "D" },
            { text: "Havada gri bulutlar var ve yağmur yağıyor.", type: "true_false", answer: "Y" }
        ]
    },
    {
        title: "RESİM YORUMLAMA",
        instruction: "Aşağıdaki cümleleri resme göre okuyup cevapla. Cümle Doğruysa (D) yanlışsa (Y) harfi koy.",
        imagePrompt: "Hyper-realistic winter street at dusk. Warm orange light from street lamps reflecting on fresh snow. A red vintage car is parked near a bakery. An old man in a green coat is walking a white poodle. On the bakery window, there is a golden 'Closed' sign and a small cat silhouette.",
        alt: "Karlı bir kış akşamında sokak lambaları ve kırmızı araba.",
        questions: [
            { text: "Fırının camında 'Kapalı' yazan altın rengi bir tabela var.", type: "true_false", answer: "D" },
            { text: "Sokak lambalarından mavi renkli soğuk bir ışık yayılıyor.", type: "true_false", answer: "Y" },
            { text: "Yaşlı adam yeşil bir manto giymiş.", type: "true_false", answer: "D" },
            { text: "Fırının önünde park halinde sarı bir okul otobüsü var.", type: "true_false", answer: "Y" },
            { text: "Yaşlı adam beyaz bir köpeği yürüyüşe çıkarmış.", type: "true_false", answer: "D" },
            { text: "Sokaktaki karlar erimiş ve her yer çamur olmuş.", type: "true_false", answer: "Y" },
            { text: "Fırın camındaki silüet bir kediye aittir.", type: "true_false", answer: "D" },
            { text: "Park halindeki antika arabanın rengi kırmızıdır.", type: "true_false", answer: "D" },
            { text: "Camın arkasında bir köpek dışarıyı izliyor.", type: "true_false", answer: "Y" }
        ]
    },
    {
        title: "RESİM YORUMLAMA",
        instruction: "Aşağıdaki cümleleri resme göre okuyup cevapla. Cümle Doğruysa (D) yanlışsa (Y) harfi koy.",
        imagePrompt: "Vibrant underwater coral reef scene. Deep blue water with shafts of sunlight piercing through. A large orange octopus is hiding behind purple coral. A school of neon blue fish is swimming in a spiral. A sunken wooden treasure chest is half-buried in the white sand, slightly open showing gold coins.",
        alt: "Mercan resifleri arasında saklanan ahtapot ve hazine sandığı.",
        questions: [
            { text: "Büyük ahtapot mor renkli mercanın arkasına saklanmış.", type: "true_false", answer: "D" },
            { text: "Hazine sandığının kapağı tamamen kapalı.", type: "true_false", answer: "Y" },
            { text: "Mavi balıklar sarmal şeklinde yüzüyorlar.", type: "true_false", answer: "D" },
            { text: "Kumların arasında paslı bir çapa var.", type: "true_false", answer: "Y" },
            { text: "Ahtapotun rengi parlak turuncudur.", type: "true_false", answer: "D" },
            { text: "Sandığın içinden gümüş sikkeler dökülüyor.", type: "true_false", answer: "Y" },
            { text: "Hazine sandığı kısmen beyaz kuma gömülü duruyor.", type: "true_false", answer: "D" },
            { text: "Su altı sahnesi karanlık ve ürkütücü görünüyor.", type: "true_false", answer: "Y" }
        ]
    },
    {
        title: "RESİM YORUMLAMA",
        instruction: "Aşağıdaki cümleleri resme göre okuyup cevapla. Cümle Doğruysa (D) yanlışsa (Y) harfi koy.",
        imagePrompt: "Whimsical ancient library with floating books and glowing lanterns. High arched ceilings. A young girl with round glasses is sitting on a rolling ladder, holding a thick blue book. A small mechanical owl is perched on a stack of encyclopedias. Dust motes dancing in the light beams.",
        alt: "Uçan kitaplar ve ışıldayan fenerlerle dolu masalsı bir kütüphane.",
        questions: [
            { text: "Küçük kız yuvarlak çerçeveli gözlük takıyor.", type: "true_false", answer: "D" },
            { text: "Ansiklopedilerin üzerinde canlı ve siyah bir kedi oturuyor.", type: "true_false", answer: "Y" },
            { text: "Kızın elinde kalın, mavi ciltli bir kitap var.", type: "true_false", answer: "D" },
            { text: "Kütüphanenin tavanı dümdüz ve alçaktır.", type: "true_false", answer: "Y" },
            { text: "Kütüphanede bazı kitaplar havada uçuyor.", type: "true_false", answer: "D" },
            { text: "Kitapların üzerinde duran kuş mekanik bir baykuştur.", type: "true_false", answer: "D" },
            { text: "Kız yerde yumuşak bir minderin üzerinde oturuyor.", type: "true_false", answer: "Y" },
            { text: "Odadaki ışık demetleri arasında toz zerreleri görülüyor.", type: "true_false", answer: "D" }
        ]
    }
];

export const generateOfflineVisualInterpretation = async (options: GeneratorOptions): Promise<WorksheetData> => {
    const opts = options as Record<string, unknown>;
    const customParams = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
    const { worksheetCount = 1 } = options;
    const topic = String(options.topic || customParams.topic || '').trim();
    const ageGroup = String(options.ageGroup || customParams.ageGroup || '8-10');
    const gradeLevel = String(opts.gradeLevel || customParams.gradeLevel || '');
    const visualStyle = String(opts.visualStyle || customParams.visualStyle || 'illustration');
    const visualComplexityLevel = String(opts.visualComplexityLevel || customParams.visualComplexityLevel || 'medium');
    const visualInterpretationStyle = String(opts.visualInterpretationStyle || customParams.visualInterpretationStyle || 'true_false');
    const requestedCount = Number(opts.itemCountVisual ?? options.itemCount ?? customParams.itemCount ?? 6);
    const questionCount = Number.isFinite(requestedCount) && requestedCount > 0 ? Math.min(Math.round(requestedCount), 10) : 6;

    return Array.from({ length: worksheetCount ?? 1 }, () => {
        const scene = topic
            ? (VISUAL_SCENES.find((s) => s.alt.toLowerCase().includes(topic.toLowerCase())) || VISUAL_SCENES[getRandomInt(0, VISUAL_SCENES.length - 1)])
            : VISUAL_SCENES[getRandomInt(0, VISUAL_SCENES.length - 1)];
        const selectedQuestions = scene.questions.slice(0, questionCount);

        return {
            id: crypto.randomUUID(),
            activityType: "VISUAL_INTERPRETATION",
            title: topic ? `${scene.title}: ${topic}` : scene.title,
            instruction: scene.instruction,
            settings: {
                topic,
                ageGroup,
                gradeLevel,
                visualStyle,
                visualComplexityLevel,
                visualInterpretationStyle,
                itemCount: questionCount,
            },
            layoutArchitecture: {
                blocks: [
                    {
                        type: "image",
                        content: {
                            prompt: scene.imagePrompt,
                            alt: scene.alt
                        }
                    },
                    {
                        type: "question",
                        content: {
                            items: selectedQuestions
                        }
                    }
                ]
            },
            pedagogicalNote: `Görsel yorumlama (${ageGroup} yaş, ${visualStyle}, ${questionCount} soru); görsel-metin ilişkisi ve çıkarım becerisini güçlendirir.`,
        };
    });
};

