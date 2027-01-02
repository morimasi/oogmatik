import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { WorksheetBuilder } from '../generators/core/WorksheetBuilder';

function formatFriendlyTitle(type: ActivityType): string {
  const words = String(type)
    .replace(/^INFOGRAPHIC_/, '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .split(' ');
  const capitalized = words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return `${capitalized} Etkinliği`;
}

/**
 * generateOfflineFallback — Çevrimdışı (Hızlı) Pedagojik Yedek Motoru
 *
 * Özel bir offline jeneratörü bulunmayan etkinlikler için
 * disleksi ve DEHB dostu, tam yapılandırılmış pedagojik A4 çalışma kâğıdı üretir.
 * Kesinlikle hata mesajı veya boş alan basmaz; tam doldurulabilir çalışma sunar.
 */
export async function generateOfflineFallback(
  type: ActivityType,
  options: GeneratorOptions
): Promise<SingleWorksheetData> {
  const opts = options as Record<string, unknown>;
  const customParams = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const difficulty = String(options.difficulty || customParams.difficulty || 'Orta');
  const topic = String(options.topic || customParams.topic || 'Genel Öğrenme');
  const rawCount = Number(options.itemCount ?? customParams.itemCount ?? 3);
  const itemCount = Number.isFinite(rawCount) && rawCount > 0 ? Math.min(Math.round(rawCount), 10) : 3;
  const title = formatFriendlyTitle(type);

  const builder = new WorksheetBuilder(type, title)
    .addPremiumHeader()
    .setInstruction(
      'Aşağıdaki adımları dikkatle inceleyiniz, soruları okuyarak boş bırakılan alanlara yanıtlarınızı yazınız.'
    );

  // 1. Temel Bilgi ve Rehber İpucu Bloğu (Scaffolding)
  builder.addPrimaryActivity('text', {
    content: `### 📌 Öğrenme ve Keşif Alanı (${topic})\nBu çalışma kağıdı, **${title}** becerisini **${difficulty}** seviyede adım adım geliştirmek için özel olarak kurgulanmıştır. Yönergeleri takip ederek etkinliği tamamlayınız.`,
    style: {
      backgroundColor: '#f8fafc',
      padding: '12px 16px',
      borderRadius: '12px',
      border: '1px solid #e2e8f0',
      color: '#1e293b',
      fontSize: 13,
      lineHeight: 1.6,
    },
  });

  // 2. Yapılandırılmış Soru ve Alıştırma Maddeleri (itemCount ayarına göre dinamik)
  const stepTemplates = [
    `1. Adım (Başlangıç): Verilen konuyla (${topic}) ilgili en önemli 2 temel kavramı belirleyip aşağıya yazınız.`,
    `2. Adım (Uygulama): Belirlediğiniz kavramlar arasındaki mantıksal veya işlevsel ilişkiyi bir cümleyle açıklayınız.`,
    `3. Adım (Derinleştirme): Bu kavramları günlük hayatınızda nerede ve nasıl gözlemleyebilirsiniz? Bir örnek veriniz.`,
    `4. Adım (Karşılaştırma): (${topic}) ile ilgili iki farklı özelliği veya durumu karşılaştırınız.`,
    `5. Adım (Soru Üretme): Bu konuyla ilgili arkadaşınıza sorabileceğiniz kısa bir soru yazınız.`,
    `6. Adım (Özetleme): (${topic}) konusunu en fazla 2 kısa cümleyle özetleyiniz.`,
    `7. Adım (Sınıflandırma): Bu konuyla ilgili 3 anahtar kelimeyi önem sırasına göre yazınız.`,
    `8. Adım (Bağlantı Kurma): Bu konunun daha önce öğrendiğiniz başka bir konuyla benzer yönünü yazınız.`,
    `9. Adım (Çözüm Önerme): (${topic}) konusunda karşılaşılabilecek bir soruna yaratıcı bir çözüm öneriniz.`,
    `10. Adım (Değerlendirme): Bugünkü çalışmada en çok dikkatinizi çeken bilgiyi yazınız.`,
  ];
  const questionItems = Array.from({ length: itemCount }, (_, idx) => ({
    id: `q${idx + 1}`,
    prompt: stepTemplates[idx % stepTemplates.length],
    lines: 2,
  }));
  builder.addPrimaryActivity('question', {
    items: questionItems,
  });

  // 3. Destekleyici Pekiştirme Drili
  const includeSelfEval = customParams.includeSelfEval !== false;
  if (includeSelfEval) {
    builder.addSupportingDrill(
      'Kavram Kontrolü ve Eşleştirme',
      {
        description: 'Öğrendiğiniz kavramları aşağıdaki durumlarla eşleştiriniz ve doğruluk kutusunu işaretleyiniz.',
        options: [
          '[ ] Kavramın tanımını ve temel işlevini anladım.',
          '[ ] Günlük yaşamdan en az bir somut örnek bulabildim.',
          '[ ] Çözüm yolunu kendi cümlelerimle ifade edebildim.',
        ],
      },
      'text'
    );
  }

  // 4. Öğretmen / Pedagojik Not
  builder.addPrimaryActivity('text', {
    content: `💡 **Öğretmen ve Veli Notu:** Bu etkinlik; özel öğrenme desteğine ihtiyaç duyan çocuklarda kavramsal haritalama, sözel ifade ve çalışma belleği fonksiyonlarını eşzamanlı olarak destekler.`,
    style: {
      backgroundColor: '#fef3c7',
      padding: '8px 12px',
      borderRadius: '8px',
      border: '1px solid #fde68a',
      color: '#92400e',
      fontSize: 11,
    },
  });

  const built = builder.addSuccessIndicator().build() as Record<string, unknown>;
  const sp = opts.studentProfile as { ageGroup?: string; learningDisabilityProfile?: string } | undefined;
  const profileNote = sp?.learningDisabilityProfile
    ? ` [Öğrenci Odak: ${sp.learningDisabilityProfile}${sp.ageGroup ? ` · ${sp.ageGroup} yaş` : ''}]`
    : '';
  built.pedagogicalNote = `Bu ${title} etkinliği (${difficulty} seviye, ${itemCount} madde); kavramsal haritalama, sözel ifade ve çalışma belleği becerilerini adım adım destekler.${profileNote}`;
  return built as SingleWorksheetData;
}
