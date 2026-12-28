import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export const generateOfflineInferenceDetective = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = Math.min(resolveCompactCount(options, 3), 4);
  const clueHighlight = options.customParams?.clueHighlight !== false && difficulty !== 'Zor';
  const responseFormat = (options.customParams?.responseFormat as string) || 'table';

  const cases = [
    ['Kerem şemsiyesini evde unuttu; döndüğünde saçlarından sular damlıyordu.', clueHighlight ? 'Saçlarından sular damlıyor' : '________________', '________'],
    ['Elif montunu giyip atkısını sardı, camdaki buz çiçeklerine baktı.', clueHighlight ? 'Mont, atkı, buz çiçekleri' : '________________', '________'],
    ['Mert boş tabağını mutfağa götürüp ellerini yıkadı.', clueHighlight ? 'Boş tabak' : '________________', '________'],
    ['Zeynep alarmı kurmadan uyudu ve güneş yükseldiğinde telaşla uyandı.', clueHighlight ? 'Güneş yükseldi, telaşlandı' : '________________', '________'],
  ].slice(0, count);

  const blocks: Array<Record<string, unknown>> = [
    { type: 'header', content: { title: 'Çıkarım & İpucu Dedektifi', subtitle: `Zorluk: ${difficulty} · Format: ${responseFormat === 'hybrid' ? 'Tablo + Doğrulama' : 'Dedektif Tablosu'}` } },
    { type: 'table', content: { headers: ['Vaka Metni', 'Metindeki İpucu', 'Çıkarımım'], rows: cases } },
  ];

  if (responseFormat === 'hybrid') {
    blocks.push({
      type: 'text',
      content: { text: 'Doğrulama: En güçlü çıkarımınızı seçin ve tek cümleyle gerekçesini yazın: ________________________________________' },
    });
  }

  return buildCompactWorksheet({
    title: 'Çıkarım & İpucu Dedektifi',
    instruction: 'Metindeki ipucunu okuyun, ön bilginizle birleştirerek çıkarımınızı yazın.',
    pedagogicalNote: 'Çıkarım yapma, metinde doğrudan yazmayan bilgiyi ipuçlarından yapılandırarak okuduğunu anlama derinliğini artırır.',
    difficulty,
    targetSkills: ['Çıkarım Yapma', 'Neden-Sonuç İlişkisi', 'Eleştirel Okuma'],
    blocks,
  });
};
