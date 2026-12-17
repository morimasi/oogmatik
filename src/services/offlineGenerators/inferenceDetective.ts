import { GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export const generateOfflineInferenceDetective = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = Math.min(resolveCompactCount(options, 3), 4);
  const cases = [
    ['Kerem şemsiyesini evde unuttu; döndüğünde saçlarından sular damlıyordu.', 'Saçlarından sular damlıyor', '________'],
    ['Elif montunu giyip atkısını sardı, camdaki buz çiçeklerine baktı.', 'Mont, atkı, buz çiçekleri', '________'],
    ['Mert boş tabağını mutfağa götürüp ellerini yıkadı.', 'Boş tabak', '________'],
    ['Zeynep alarmı kurmadan uyudu ve güneş yükseldiğinde telaşla uyandı.', 'Güneş yükseldi, telaşlandı', '________'],
  ].slice(0, count);

  return buildCompactWorksheet({
    title: 'Çıkarım & İpucu Dedektifi',
    instruction: 'Metindeki ipucunu okuyun, ön bilginizle birleştirerek çıkarımınızı yazın.',
    pedagogicalNote: 'Çıkarım yapma, metinde doğrudan yazmayan bilgiyi ipuçlarından yapılandırarak okuduğunu anlama derinliğini artırır.',
    difficulty,
    targetSkills: ['Çıkarım Yapma', 'Neden-Sonuç İlişkisi', 'Eleştirel Okuma'],
    blocks: [
      { type: 'header', content: { title: 'Çıkarım & İpucu Dedektifi', subtitle: `Zorluk: ${difficulty}` } },
      { type: 'table', content: { headers: ['Vaka Metni', 'Metindeki İpucu', 'Çıkarımım'], rows: cases } },
    ],
  });
};
