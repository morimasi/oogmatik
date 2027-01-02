import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';

export type MathStepProblemType = 'toplama-cikarma' | 'carpma-bolme' | 'kesir' | 'problem';

export interface MathStepItem {
  id: string;
  problem: string;
  prompts: {
    understand: string;
    plan: string;
    solve: string;
    check: string;
  };
  solution: {
    understand: string;
    plan: string;
    solve: string;
    check: string;
  };
  answer: string;
}

export interface InfographicMathStepPayload {
  problemType: MathStepProblemType;
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  items: MathStepItem[];
  workedExample: boolean;
  includeSummaryBox: boolean;
  includeSelfEval: boolean;
  showAnswerKey: boolean;
  difficulty: string;
}

const PROBLEM_TYPES: MathStepProblemType[] = ['toplama-cikarma', 'carpma-bolme', 'kesir', 'problem'];

const normalizeType = (raw: unknown): MathStepProblemType =>
  PROBLEM_TYPES.includes(raw as MathStepProblemType) ? (raw as MathStepProblemType) : 'problem';

const normalizeLayout = (raw: unknown): InfographicMathStepPayload['layoutStyle'] =>
  raw === 'modern' || raw === 'minimal' ? raw : 'dyslexic-high-contrast';

const buildItem = (type: MathStepProblemType, difficulty: string, index: number): MathStepItem => {
  const base = difficulty === 'Kolay' ? 0 : difficulty === 'Zor' ? 6 : 3;
  const a = base + 12 + index * 4;
  const b = 4 + index * 2 + (difficulty === 'Zor' ? 5 : 0);
  const x = 3 + index + (difficulty === 'Zor' ? 4 : difficulty === 'Kolay' ? 1 : 2);
  const y = 3 + ((index + base) % 4);

  if (type === 'toplama-cikarma') {
    if (index % 2 === 0) {
      const answer = a - b;
      return {
        id: `math_step_${index + 1}`,
        problem: `Bir kırtasiyede ${a} defter vardı. ${b} tanesi satıldı. Kaç defter kaldı?`,
        prompts: {
          understand: 'Verilenleri ve istenen sonucu yaz.',
          plan: 'Hangi işlemi kullanacağını yaz.',
          solve: 'İşlemi kur ve sonucu bul.',
          check: 'Toplama ile sağlama yap.',
        },
        solution: {
          understand: `Verilen: ${a} defter başlangıçta, ${b} defter satıldı. İstenen: Kalan defter sayısı.`,
          plan: `Azalma olduğu için çıkarma yapılır: ${a} − ${b}.`,
          solve: `${a} − ${b} = ${answer}`,
          check: `Sağlama: ${answer} + ${b} = ${a}`,
        },
        answer: String(answer),
      };
    }
    const answer = a + b;
    return {
      id: `math_step_${index + 1}`,
      problem: `Kütüphaneye ${a} öykü kitabı ve ${b} şiir kitabı geldi. Toplam kaç kitap geldi?`,
      prompts: {
        understand: 'Verilenleri ve istenen sonucu yaz.',
        plan: 'Hangi işlemi kullanacağını yaz.',
        solve: 'İşlemi kur ve sonucu bul.',
        check: 'Çıkarma ile sağlama yap.',
      },
      solution: {
        understand: `Verilen: ${a} öykü kitabı, ${b} şiir kitabı. İstenen: Toplam kitap sayısı.`,
        plan: `Birleştirme olduğu için toplama yapılır: ${a} + ${b}.`,
        solve: `${a} + ${b} = ${answer}`,
        check: `Sağlama: ${answer} − ${b} = ${a}`,
      },
      answer: String(answer),
    };
  }

  if (type === 'carpma-bolme') {
    if (index % 2 === 0) {
      const total = x * y;
      return {
        id: `math_step_${index + 1}`,
        problem: `Her kutuda ${x} boya kalemi var. ${y} kutu alındı. Toplam kaç boya kalemi alındı?`,
        prompts: {
          understand: 'Bir kutudaki sayıyı ve kutu sayısını yaz.',
          plan: 'Eşit gruplar için hangi işlemi kullanacağını yaz.',
          solve: 'Çarpma işlemini yap.',
          check: 'Bölme ile sağlama yap.',
        },
        solution: {
          understand: `Verilen: Her kutuda ${x} kalem, toplam ${y} kutu. İstenen: Toplam kalem sayısı.`,
          plan: `Eşit grupların toplamı için çarpma: ${x} × ${y}.`,
          solve: `${x} × ${y} = ${total}`,
          check: `Sağlama: ${total} ÷ ${y} = ${x}`,
        },
        answer: String(total),
      };
    }
    const perChild = y + 1;
    const total = perChild * x;
    return {
      id: `math_step_${index + 1}`,
      problem: `${total} şeker ${x} çocuğa eşit paylaştırıldı. Her çocuğa kaç şeker düştü?`,
      prompts: {
        understand: 'Toplamı ve kişi sayısını yaz.',
        plan: 'Eşit paylaşım için hangi işlemi kullanacağını yaz.',
        solve: 'Bölme işlemini yap.',
        check: 'Çarpma ile sağlama yap.',
      },
      solution: {
        understand: `Verilen: ${total} şeker, ${x} çocuk. İstenen: Her çocuğa düşen şeker sayısı.`,
        plan: `Eşit paylaşım için bölme: ${total} ÷ ${x}.`,
        solve: `${total} ÷ ${x} = ${perChild}`,
        check: `Sağlama: ${perChild} × ${x} = ${total}`,
      },
      answer: String(perChild),
    };
  }

  if (type === 'kesir') {
    const den = index % 2 === 0 ? 8 : 10;
    const num = 2 + ((index + base) % (den - 3));
    const remaining = den - num;
    return {
      id: `math_step_${index + 1}`,
      problem: `${den} eşit dilime bölünmüş bir pastanın ${num} dilimi yendi. Pastanın kaçta kaçı kaldı? Kalan dilim sayısını da yaz.`,
      prompts: {
        understand: 'Bütünün kaç eşit parçaya bölündüğünü ve yenilen kısmı yaz.',
        plan: 'Kalan parçayı bulmak için hangi işlemi yapacağını yaz.',
        solve: 'Kesri ve kalan dilim sayısını yaz.',
        check: 'Yenilen ve kalan dilimlerin toplamı bütüne eşit mi?',
      },
      solution: {
        understand: `Verilen: Bütün ${den} eşit dilim, ${num} dilim yendi. İstenen: Kalan kesir ve dilim sayısı.`,
        plan: `Çıkarma yapılır: ${den} − ${num}.`,
        solve: `Kalan ${remaining} dilim, yani ${remaining}/${den}.`,
        check: `Sağlama: ${num} + ${remaining} = ${den}`,
      },
      answer: `${remaining}/${den} (${remaining} dilim)`,
    };
  }

  const c = 3 + (index % 3);
  const total = a + b - c;
  return {
    id: `math_step_${index + 1}`,
    problem: `Ali'nin ${a} TL'si vardı. Annesi ${b} TL daha verdi. Ali ${c} TL'ye kitap aldı. Ali'nin kaç TL'si kaldı?`,
    prompts: {
      understand: 'Verilen para miktarlarını sırayla yaz.',
      plan: 'Önce hangi işlemi, sonra hangi işlemi yapacağını yaz.',
      solve: 'İki adımlı işlemi yap.',
      check: 'Sonucu geri ekleyerek kontrol et.',
    },
    solution: {
      understand: `Verilen: ${a} TL vardı, ${b} TL verildi, ${c} TL harcandı. İstenen: Kalan para.`,
      plan: `Önce ekleme (${a} + ${b}), sonra çıkarma (− ${c}).`,
      solve: `${a} + ${b} = ${a + b}; ${a + b} − ${c} = ${total}`,
      check: `Sağlama: ${total} + ${c} = ${a + b}`,
    },
    answer: String(total),
  };
};

export const generateOfflineInfographicMathStep = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.infographicMathStep && typeof opts.infographicMathStep === 'object' ? opts.infographicMathStep : {}) as Record<string, unknown>;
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
  const problemType = normalizeType(pick('problemType', 'problem'));
  const layoutStyle = normalizeLayout(pick('layoutStyle', 'dyslexic-high-contrast'));
  const rawCount = Number(pick('itemCount', 4));
  const count = Math.min(Math.max(Number.isFinite(rawCount) && rawCount > 0 ? Math.round(rawCount) : 4, 2), 6);
  const items = Array.from({ length: count }, (_, index) => buildItem(problemType, difficulty, index));

  const typeLabels: Record<MathStepProblemType, string> = {
    'toplama-cikarma': 'Toplama & Çıkarma',
    'carpma-bolme': 'Çarpma & Bölme',
    kesir: 'Kesirler',
    problem: 'Çok Adımlı Problem',
  };

  const payload: InfographicMathStepPayload = {
    problemType,
    layoutStyle,
    items,
    workedExample: pick<boolean>('workedExample', true) !== false,
    includeSummaryBox: pick<boolean>('includeSummaryBox', true) !== false,
    includeSelfEval: pick<boolean>('includeSelfEval', true) !== false,
    showAnswerKey: Boolean(pick('showAnswerKey', false)),
    difficulty,
  };

  const title = `Matematik Adım İnfografiği · ${typeLabels[problemType]}`;
  return [
    {
      id: `math_steps_${Date.now()}`,
      activityType: ActivityType.INFOGRAPHIC_MATH_STEPS,
      title,
      instruction: 'Her problemi Anla → Planla → Çöz → Kontrol Et adımlarını takip ederek çözün.',
      difficulty,
      pedagogicalNote:
        'Dört adımlı problem çözme akışı, çalışma belleğini rahatlatır ve sistematik düşünme alışkanlığı kazandırır.',
      targetSkills: ['Problem Çözme', 'Matematiksel Muhakeme', 'Bilişsel Planlama'],
      printProfile: 'worksheet',
      singlePageFit: true,
      settings: { ...options },
      infographicMathStepData: payload,
    },
  ];
};
