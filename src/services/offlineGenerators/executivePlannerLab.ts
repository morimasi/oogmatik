import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export interface PlannerStep {
  id: string;
  label: string; // A, B, C...
  text: string;
  isError: boolean;
  errorReason?: string;
}

export interface PlannerScenarioTask {
  key: string;
  title: string;
  icon: string;
  targetErrorCount: number;
  steps: PlannerStep[];
}

export interface ExecutivePlannerPayload {
  includeFlowDiagram: boolean;
  includeCorrectionBox: boolean;
  includeSelfEval: boolean;
  errorCount: number;
  stepCount: number;
  tasks: PlannerScenarioTask[];
}

interface ScenarioTemplate {
  key: string;
  title: string;
  icon: string;
  normalSteps: string[];
  errorSteps: Array<{ text: string; reason: string }>;
}

const SCENARIO_TEMPLATES: ScenarioTemplate[] = [
  {
    key: 'morning_routine',
    title: 'Sabah Okula Hazırlık Rutini',
    icon: '🌅',
    normalSteps: [
      'Uyanıp yüzünü yıkamak ve kahvaltı yapmak',
      'Çorapları temiz bir şekilde giymek',
      'Ayakkabıları giyip bağcıklarını bağlamak',
      'Okul çantasını kontrol edip sırtına takmak',
      'Kapıdan çıkıp okul yoluna başlamak',
    ],
    errorSteps: [
      { text: 'Çorapları giymeden önce ayakkabıları giyip üzerine çorap geçirmek', reason: 'Önce çorap, sonra ayakkabı giyilmelidir.' },
      { text: 'Diş macununu sürmeden fırçayı kutuya koyup dişleri temizlenmiş saymak', reason: 'Diş fırçalama adımı eksik yapılmıştır.' },
      { text: 'Kapıyı açmadan dışarı çıkmaya çalışmak', reason: 'Kapı açılmadan dışarı çıkılamaz.' },
    ],
  },
  {
    key: 'school_bag',
    title: 'Okul Çantası Hazırlama Planı',
    icon: '🎒',
    normalSteps: [
      'Ertesi günün ders programına bakmak',
      'İhtiyaç duyulan defter ve kitapları masaya çıkarmak',
      'Kalemliği kontrol edip çantaya yerleştirmek',
      'Matarayı temiz suyla doldurup çantanın yan gözüne koymak',
      'Çantanın fermuarını kapatıp kapının yanına bırakmak',
    ],
    errorSteps: [
      { text: 'Çantanın fermuarını açmadan kitapları içine koymaya çalışmak', reason: 'Fermuar kapalıyken kitaplar çantaya konulamaz.' },
      { text: 'Mataraya su doldurmadan kapağını kapatıp içindeki suyu içmeye çalışmak', reason: 'Boş mataradan su içilemez.' },
      { text: 'Ders programına bakmadan sadece oyuncakları doldurmak', reason: 'Öncelik ders materyallerinde olmalıdır.' },
    ],
  },
  {
    key: 'science_experiment',
    title: 'Fen Deneyi: Tohum Çimlendirme',
    icon: '🌱',
    normalSteps: [
      'Pamuk, kap, tohum ve su gibi malzemeleri masaya dizmek',
      'Pamuğu hafifçe nemlendirip kabın tabanına sermek',
      'Tohumları nemli pamuğun üzerine dikkatlice yerleştirmek',
      'Kabı güneş gören bir pencere kenarına koymak',
      'Günlük değişimleri gözlem defterine tarih atarak yazmak',
    ],
    errorSteps: [
      { text: 'Tohumu ekmeden önce boş kabı taşana kadar suyla doldurmak', reason: 'Aşırı su tohumu çürütür, hafif nem yeterlidir.' },
      { text: 'Gözlem defterine hiçbir tarih yazmadan deneyi bitmiş ilan etmek', reason: 'Gözlem kaydı olmadan deney karşılaştırılamaz.' },
      { text: 'Tohumu karanlık bir çekmeceye kilitleyip hiç su vermemek', reason: 'Çimlenme için nem ve uygun ortam gerekir.' },
    ],
  },
  {
    key: 'kitchen_recipe',
    title: 'Mutfakta Sandviç Hazırlama',
    icon: '🥪',
    normalSteps: [
      'Ellerini sabunla en az 20 saniye yıkamak',
      'Ekmek dilimlerini ve malzemeleri temiz tabağa almak',
      'Peynir ve domatesi ekmek diliminin üzerine yerleştirmek',
      'Üst dilimi kapatıp sandviçi ikiye kesmek',
      'Kullandığın malzemeleri yerine kaldırıp masayı silmek',
    ],
    errorSteps: [
      { text: 'Ellerini yıkamadan önce sandviçi bitirip sonra tabağı yıkamaya çalışmak', reason: 'Hijyen için önce eller yıkanmalıdır.' },
      { text: 'Ekmeği kesmeden önce peyniri paketiyle birlikte araya koymak', reason: 'Ambalajlı ürün yenilemez.' },
      { text: 'Masayı toplarken tüm ekmekleri yere dökmek', reason: 'Toplama adımı düzen sağlamalıdır.' },
    ],
  },
  {
    key: 'coding_robot',
    title: 'Robotu Hedefe Kodlama',
    icon: '🤖',
    normalSteps: [
      'Başlangıç ve bitiş karesini harita üzerinde belirlemek',
      'Engellerin yerini kontrol edip güvenli yolu çizmek',
      'İleri ve dönüş komutlarını sırayla kâğıda yazmak',
      'Komutları robota yükleyip çalıştırmak',
      'Robot hedefe ulaşmazsa hatalı komutu düzeltmek',
    ],
    errorSteps: [
      { text: 'Başlangıç karesini bilmeden rastgele "İleri" komutunu 10 kez yazmak', reason: 'Planlama yapmadan kod yazmak engele çarptırır.' },
      { text: 'Robotu çalıştırmadan önce fişini prizden çekip pilini çıkarmak', reason: 'Enerjisi olmayan robot çalışamaz.' },
      { text: 'Haritadaki duvarın içinden geçmesini isteyen komut eklemek', reason: 'Duvarlardan geçiş mümkün değildir.' },
    ],
  },
  {
    key: 'library_visit',
    title: 'Kütüphaneden Kitap Ödünç Alma',
    icon: '📚',
    normalSteps: [
      'Sessizce kütüphaneye girip uygun rafı bulmak',
      'Yaş grubuna uygun ve ilgini çeken bir kitap seçmek',
      'Kitabı ödünç alma masasına götürüp görevliye vermek',
      'İade tarihini not edip kitabı çantana güvenle koymak',
      'Kitabı zamanında ve temiz bir şekilde geri teslim etmek',
    ],
    errorSteps: [
      { text: 'Kitabı ödünç alma kaydı yaptırmadan koşarak dışarı çıkmak', reason: 'Kayıt olmadan kitap ödünç alınamaz.' },
      { text: 'İade tarihini kontrol etmeden kitabı üç yıl rafta saklamak', reason: 'Diğer okurlar için zamanında iade gerekir.' },
      { text: 'Sayfaları yırtmak için kalemle çizip geri bırakmak', reason: 'Ortak kitaplara zarar verilmemelidir.' },
    ],
  },
];

const LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

function buildTaskFromTemplate(tpl: ScenarioTemplate, errorCount: number, stepCount: number, shift: number): PlannerScenarioTask {
  const clampedErrors = Math.min(Math.max(errorCount, 1), Math.min(3, tpl.errorSteps.length));
  const clampedSteps = Math.min(Math.max(stepCount, 4), 7);
  const normalNeeded = Math.max(2, clampedSteps - clampedErrors);

  type PlannerStepDraft = { text: string; isError: boolean; errorReason?: string };
  const chosenNormal: PlannerStepDraft[] = tpl.normalSteps.slice(0, normalNeeded).map((text) => ({ text, isError: false }));
  const chosenErrors: PlannerStepDraft[] = tpl.errorSteps.slice(0, clampedErrors).map((e) => ({
    text: e.text,
    isError: true,
    errorReason: e.reason,
  }));

  const combined = [...chosenNormal, ...chosenErrors];
  // Deterministically interleave / shuffle so errors aren't always at the end
  const mixed: typeof combined = [];
  for (let i = 0; i < combined.length; i++) {
    const idx = (i * 2 + shift) % combined.length;
    if (!mixed.includes(combined[idx])) {
      mixed.push(combined[idx]);
    }
  }
  for (const item of combined) {
    if (!mixed.includes(item)) mixed.push(item);
  }

  return {
    key: tpl.key,
    title: tpl.title,
    icon: tpl.icon,
    targetErrorCount: clampedErrors,
    steps: mixed.map((item, idx) => ({
      id: `${tpl.key}-step-${idx + 1}`,
      label: LABELS[idx] || String(idx + 1),
      text: item.text,
      isError: item.isError,
      errorReason: item.errorReason,
    })),
  };
}

export const generateOfflineExecutivePlannerLab = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const rawErrorCount = Number(cp.errorCount);
  const errorCount = rawErrorCount === 3 ? 3 : rawErrorCount === 2 ? 2 : 1;
  const stepCount = Math.min(Math.max(Number(cp.stepCount) || (difficulty === 'Zor' ? 6 : 5), 4), 7);
  const taskCount = Math.min(Math.max(Number(cp.taskCount) || 2, 1), 2);
  const scenarioKey = String(cp.scenario || 'morning_routine');
  const includeFlowDiagram = cp.includeFlowDiagram !== undefined ? Boolean(cp.includeFlowDiagram) : true;
  const includeCorrectionBox = cp.includeCorrectionBox !== undefined ? Boolean(cp.includeCorrectionBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = typeof cp.customTitle === 'string' && cp.customTitle.trim() ? cp.customTitle.trim() : '';

  const mainIdx = Math.max(0, SCENARIO_TEMPLATES.findIndex((t) => t.key === scenarioKey));
  const selectedTemplates: ScenarioTemplate[] = [];
  for (let i = 0; i < taskCount; i++) {
    selectedTemplates.push(SCENARIO_TEMPLATES[(mainIdx + i) % SCENARIO_TEMPLATES.length]);
  }

  const tasks = selectedTemplates.map((tpl, i) => buildTaskFromTemplate(tpl, errorCount, stepCount, i + 1));

  const firstRows = tasks[0].steps.map((s) => ['[   ]', s.text, '[  ]']);
  const title = customTitle || 'Adım Adım Planlama & Hata Ayıklama';

  const profileObj = options.studentProfile as { learningDisabilityProfile?: string } | undefined;
  const profileNote =
    profileObj?.learningDisabilityProfile === 'adhd'
      ? 'DEHB desteği odaklı Dur → Planla → Yap → Kontrol Et döngüsü, dürtüsel yanıtlamayı azaltıp adım izleme becerisini güçlendirir.'
      : 'Dur → Planla → Kontrol Et döngüsü, dürtüsel yanıtlamayı azaltıp yürütücü işlevlerden sıralama ve hata ayıklama becerilerini destekler.';

  const worksheet = buildCompactWorksheet({
    title,
    instruction: `Karışık verilen adımları inceleyin. Önce her senaryodaki ${errorCount} adet mantık hatasını işaretleyin, ardından doğru adımları 1’den başlayarak sıraya dizin.`,
    pedagogicalNote: `${profileNote} (${tasks.length} senaryo, senaryo başına ${stepCount} adım ve ${errorCount} hedef hata.)`,
    difficulty,
    targetSkills: ['Yürütücü İşlevler', 'Sıralama', 'Hata Ayıklama'],
    blocks: [
      { type: 'header', content: { title, subtitle: `Zorluk: ${difficulty} · Hedef Hata: ${errorCount}` } },
      { type: 'table', content: { headers: ['Sıra No', 'Adım Açıklaması', 'Hatalı mı?'], rows: firstRows } },
    ],
  });

  const payload: ExecutivePlannerPayload = {
    includeFlowDiagram,
    includeCorrectionBox,
    includeSelfEval,
    errorCount,
    stepCount,
    tasks,
  };

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    executivePlannerData: ExecutivePlannerPayload;
  };
  enriched.activityType = ActivityType.EXECUTIVE_PLANNER_LAB;
  enriched.executivePlannerData = payload;

  return [enriched];
};
