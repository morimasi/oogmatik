import { generateIcsCalendar, type IcsCalendar, type IcsEvent } from 'ts-ics';
import { PDFDocument } from 'pdf-lib';
import type { Curriculum } from '../types.js';
import { AppError } from '../utils/AppError.js';

/**
 * KVKK Madde 6 Uyumlu .ics Takvim Dışa Aktarımı:
 * Öğrencinin tam adı, tanısı veya klinik skoru ASLA .ics dosyasına yazılmaz.
 */
export function exportCurriculumToIcs(
    curriculum: Curriculum,
    startDate: Date = new Date()
): string {
    try {
        const events: IcsEvent[] = curriculum.schedule.map((dayPlan, index) => {
            const eventStart = new Date(startDate);
            eventStart.setDate(startDate.getDate() + index);
            eventStart.setHours(10, 0, 0, 0);

            const totalMinutes = dayPlan.activities.reduce(
                (acc, act) => acc + ((act as { durationMinutes?: number }).durationMinutes ?? 15),
                0
            );
            const eventEnd = new Date(eventStart.getTime() + totalMinutes * 60 * 1000);

            const activityTitles = dayPlan.activities
                .map((a) => `• ${a.title} (${(a as { durationMinutes?: number }).durationMinutes ?? 15} dk)`)
                .join('\n');

            return {
                uid: `bdmind-${curriculum.id}-day-${dayPlan.day}@bdmind.local`,
                stamp: { date: new Date() },
                start: { date: eventStart },
                end: { date: eventEnd },
                summary: `bdmind Çalışma Seansı — Gün ${dayPlan.day}: ${dayPlan.focus}`,
                description: `Odak: ${dayPlan.focus}\n\nAktiviteler:\n${activityTitles}`,
            };
        });

        const calendar: IcsCalendar = {
            version: '2.0',
            prodId: '-//bdmind//Akilli Mufredat Studyosu//TR',
            events,
        };

        return generateIcsCalendar(calendar);
    } catch (error) {
        throw new AppError(
            'Takvim (.ics) dosyası oluşturulurken bir hata oluştu.',
            'ICS_EXPORT_ERROR',
            500,
            { cause: String(error) }
        );
    }
}

/**
 * pdf-lib kullanarak mevcut bir BEP/MEB PDF şablonundaki form alanlarını
 * programatik olarak doldurur ve düzenlenemez hale getirir (flatten).
 */
export async function fillBepPdfTemplate(
    templateBytes: Uint8Array,
    fields: Record<string, string>
): Promise<Uint8Array> {
    try {
        const pdfDoc = await PDFDocument.load(templateBytes);
        const form = pdfDoc.getForm();

        for (const [fieldName, value] of Object.entries(fields)) {
            try {
                const textField = form.getTextField(fieldName);
                textField.setText(value);
            } catch {
                // Şablonda bulunmayan alanlar sessizce atlanır
            }
        }

        form.flatten();
        return await pdfDoc.save();
    } catch (error) {
        throw new AppError(
            'BEP PDF şablonu doldurulurken bir hata oluştu.',
            'PDF_FORM_FILL_ERROR',
            500,
            { cause: String(error) }
        );
    }
}
