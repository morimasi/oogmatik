import { ActivityType } from '../../types/activity';
import { GeneratorOptions } from '../../types/core';
import { shuffle } from './helpers';
import { SHORT_ANSWER_QUESTION_POOL, GENERIC_QUESTIONS } from './shortAnswerData';

export const generateOfflineShortAnswer = async (
  options: GeneratorOptions
): Promise<unknown[]> => {
  const { difficulty = 'Orta' } = options;
  const opts = options as Record<string, unknown>;
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const topic = (opts.topic as string) || (cp.topic as string) || 'Genel Kültür';
  const itemCount = Math.min(Math.max(Number(opts.itemCount || opts.itemCountShort || cp.itemCount || 8), 2), 16);
  const activityType = (opts.activityType as ActivityType) || ActivityType.SHORT_ANSWER;

  const lineStyle = (opts.lineStyle as string) || (cp.lineStyle as string) || 'single';
  const answerLineCount = Math.min(Math.max(Number(opts.answerLineCount || cp.answerLineCount || 3), 1), 5);
  const fontSize = (opts.fontSize as string) || (cp.fontSize as string) || 'medium';
  const columns = Number(cp.columns || 2) === 1 ? 1 : 2;
  const includeHints = opts.includeHints !== undefined ? Boolean(opts.includeHints) : cp.includeHints !== false;
  const includePoints = opts.includePoints !== undefined ? Boolean(opts.includePoints) : cp.includePoints !== false;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  const topicAliases: Record<string, string> = {
    'Genel Kültür': 'Genel Kültür',
    'Bilim': 'Bilim & Teknoloji',
    'Bilim & Teknoloji': 'Bilim & Teknoloji',
    'Tarih': 'Türk Tarihi',
    'Türk Tarihi': 'Türk Tarihi',
    'Doğa': 'Doğa & Çevre',
    'Doğa & Çevre': 'Doğa & Çevre',
  };
  const resolvedTopic = topicAliases[topic] || topic;

  const richPool = (SHORT_ANSWER_QUESTION_POOL as Record<string, { q: string; h: string }[]>)[resolvedTopic];
  let pool: { q: string; a?: string; hint: string }[];
  if (richPool && richPool.length > 0) {
    pool = richPool.map((item) => ({ q: item.q, hint: item.h || '', a: '' }));
  } else {
    pool = (GENERIC_QUESTIONS as string[]).map((q) => ({
      q,
      hint: `${resolvedTopic} konusuyla ilişkilendirerek kısaca yanıtla.`,
      a: '',
    }));
  }

  const questions = shuffle([...pool]).slice(0, Math.min(itemCount, pool.length));
  const pointsEach = questions.length > 0 ? Math.max(5, Math.round(100 / questions.length)) : 10;

  return [
    {
      id: `short_answer_global_${Date.now()}`,
      activityType,
      title: `${resolvedTopic}: Kısa Cevaplı Sorular`,
      instruction: 'Aşağıdaki soruları dikkatlice okuyup verilen boşluklara kısa, açık ve net cevaplar yazın.',
      difficulty,
      pedagogicalNote:
        'Kısa cevaplı açık uçlu sorular, hatırlama, kavram özetleme ve yazılı ifade becerilerini güçlendirir. İpucu desteği disleksi ve DEHB desteğine ihtiyacı olan öğrencilerin başlangıç kaygısını azaltır.',
      printProfile: 'worksheet',
      singlePageFit: true,
      settings: {
        ...options,
        topic: resolvedTopic,
        lineStyle,
        answerLineCount,
        fontSize,
        columns,
        includeHints,
        includePoints,
        includeSelfEval,
      },
      content: {
        questions: questions.map((q, idx) => ({
          id: `q_${idx}`,
          text: q.q,
          answer: q.a || '',
          hint: q.hint,
          points: pointsEach,
        })),
        insight: {
          title: 'Sınav ve Düşünme İpucu',
          text: 'Emin olmadığın soruyu önce atla, tüm soruları bitirdikten sonra geri dönüp ipucunu tekrar oku.',
        },
      },
    },
  ];
};

export default generateOfflineShortAnswer;
