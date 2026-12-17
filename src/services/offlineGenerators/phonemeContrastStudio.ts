import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export const generateOfflinePhonemeContrastStudio = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const targetPair = (options.customParams?.targetPair as string) || 'b-d';
  const count = resolveCompactCount(options, 6);
  const pairs = [
    ['Arıların yaptığı tatlı besin', 'bal / dal'],
    ['Ağacın ince kolu', 'dal / bal'],
    ['Denizde yüzen taşıt', 'bot / dot'],
    ['Kışın giyilen ayakkabı', 'bot / pot'],
    ['İçine eşya konulan kap', 'kap / gap'],
    ['Süt içilen küçük bardak', 'fincan / vincan'],
    ['Müzik dinlenen cihaz', 'radyo / ladyo'],
    ['Yazı yazılan araç', 'kalem / galem'],
  ].slice(0, count);

  return buildCompactWorksheet({
    title: 'Karıştırılan Harf & Ses Çiftleri Matrisi',
    instruction: `Hedef ses çiftine (${targetPair}) dikkat ederek doğru kelimeyi daire içine alın.`,
    pedagogicalNote: 'Minimal çiftler (minimal pairs), görsel veya işitsel olarak karıştırılan harfleri anlam bağlamında kalıcı olarak ayrıştırır.',
    difficulty,
    targetSkills: ['Fonolojik Ayrıştırma', 'Görsel Dikkat', 'Kelime Tanıma'],
    blocks: [
      { type: 'header', content: { title: 'Karıştırılan Harf & Ses Çiftleri', subtitle: `Zorluk: ${difficulty} · Çift: ${targetPair.toUpperCase()}` } },
      { type: 'table', content: { headers: ['Anlam İpucu', 'Doğru Kelimeyi Seç'], rows: pairs } },
    ],
  });
};
