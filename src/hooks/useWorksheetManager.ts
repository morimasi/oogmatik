import { useAuthStore } from '../store/useAuthStore';
import { useStudentStore } from '../store/useStudentStore';
import { useWorksheetStore } from '../store/useWorksheetStore';
import { useMatProblemStore } from '../store/useMatProblemStore';
import { useToastStore } from '../store/useToastStore';
import { useFascicleStore } from '../store/useFascicleStore';
import { worksheetService } from '../services/worksheetService';
import { ActivityType, SingleWorksheetData, SavedWorksheet, Curriculum, SavedAssessment, StyleSettings, StudentProfile, WorksheetData, View } from '../types';
import { ACTIVITIES, ACTIVITY_CATEGORIES } from '../constants';

export const useWorksheetManager = (
    styleSettings: StyleSettings,
    studentProfile: StudentProfile | null,
    setStudentProfile: (profile: StudentProfile | null) => void,
    setStyleSettings: (settings: StyleSettings) => void,
    setIsAuthModalOpen: (open: boolean) => void,
    setSelectedSavedReport: (report: SavedAssessment | null) => void,
    setLoadedCurriculum: (curriculum: Curriculum | null) => void,
    navigateTo: (view: View) => void,
    setIsSidebarExpanded: (expanded: boolean) => void
) => {
    const { user } = useAuthStore();
    const { activeStudent, setActiveStudent, students } = useStudentStore();
    const { setSelectedActivity, setWorksheetData, setStudioData, setActiveWorksheet } = useWorksheetStore();
    const toast = useToastStore();

    const addSavedWorksheet = async (
        name: string,
        activityType: ActivityType,
        data: WorksheetData
    ) => {
        if (!user) {
            setIsAuthModalOpen(true);
            return null;
        }
        const activity = ACTIVITIES.find((a) => a.id === activityType);
        const category = ACTIVITY_CATEGORIES.find((c) => c.activities.includes(activityType));
        if (!activity || !category) return null;
        try {
            const saved = await worksheetService.saveWorksheet(
                user.id,
                name,
                activityType,
                data as SingleWorksheetData[],
                activity.icon,
                { id: category.id, title: category.title },
                styleSettings,
                studentProfile || (activeStudent ? {
                    name: activeStudent.name,
                    grade: activeStudent.grade,
                    date: new Date().toLocaleDateString('tr-TR'),
                    school: ''
                } : undefined),
                activeStudent?.id || studentProfile?.studentId,
                activeStudent?.name || studentProfile?.name
            );
            toast.success(`Etkinlik "${name}" adıyla arşivinize kaydedildi.`);
            return saved.id;
        } catch (e: unknown) {
            toast.error(`Kaydedilirken bir hata oluştu: ${(e as Error).message}.`);
            return null;
        }
    };

    const loadSavedWorksheet = (item: SavedWorksheet | Curriculum | SavedAssessment) => {
        const it = item as unknown as Record<string, unknown>;
        if (it.report || it.activityType === ActivityType.ASSESSMENT_REPORT) {
            setSelectedSavedReport(item as SavedAssessment);
            return;
        }
        if (it.schedule && it.durationDays) {
            setLoadedCurriculum(item as Curriculum);
            navigateTo('curriculum');
            return;
        }

        // --- Studio Routing ---
        const studioViews: Record<string, View> = {
            [ActivityType.MATH_STUDIO]: 'math-studio',
            [ActivityType.MAT_SINAV]: 'mat-sinav-studyosu',
            [ActivityType.SINAV]: 'sinav-studyosu',
            [ActivityType.SARI_KITAP_STUDIO]: 'sari-kitap-studio',
            [ActivityType.AI_OKUMA_STUDIO]: 'ai-okuma-studio',
            [ActivityType.KELIME_CUMLE]: 'kelime-cumle-studio',
            [ActivityType.PREMIUM_STUDIO]: 'activity-studio',
            [ActivityType.INFOGRAPHIC_STUDIO]: 'infographic-studio',
            [ActivityType.FASCICLE]: 'fascicle-studio',
            'mat-problem': 'mat-problem-studyosu',
            [ActivityType.MAT_PROBLEM]: 'mat-problem-studyosu',
        };

        const targetView = studioViews[it.activityType as string];

        if (targetView) {
            let wd = it.worksheetData || it.content;
            if (typeof wd === 'string') { try { wd = JSON.parse(wd); } catch { wd = []; } }
            // Stüdyolarda worksheetData genellikle array içindeki ilk objedir (isMathStudio: true vb.)
            const studioPayload = Array.isArray(wd) ? wd[0] : wd;

            if (it.activityType === 'mat-problem' || it.activityType === ActivityType.MAT_PROBLEM) {
                if (studioPayload) {
                    useMatProblemStore.getState().setAktifProblemSeti(studioPayload);
                }
                navigateTo('mat-problem-studyosu');
                setIsSidebarExpanded(true);
                return;
            }

            if (it.activityType === ActivityType.FASCICLE) {
                useFascicleStore.getState().setFascicle({
                    id: it.originalWorksheetId || it.id,
                    metadata: studioPayload.metadata,
                    items: studioPayload.items,
                    createdAt: it.createdAt || new Date().toISOString(),
                    creatorId: it.userId || '',
                    assignedStudentIds: it.studentId ? [it.studentId] : [],
                    isDraft: false
                } as unknown as import('../types').FascicleDocument);
                navigateTo(targetView);
                setIsSidebarExpanded(true);
                return;
            }

            setStudioData(studioPayload);
            setSelectedActivity(it.activityType as ActivityType);
            setActiveWorksheet(it.id as string, it.name as string);
            navigateTo(targetView);
            setIsSidebarExpanded(true);
            return;
        }

        setSelectedActivity(it.activityType as ActivityType);
        let wd = it.worksheetData;
        if (typeof wd === 'string') { try { wd = JSON.parse(wd); } catch { wd = []; } }
        if (wd && typeof wd === 'object' && !Array.isArray(wd)) { wd = [wd]; }
        setWorksheetData(Array.isArray(wd) ? wd : null);
        setActiveWorksheet(it.id as string, it.name as string);

        if (it.styleSettings) setStyleSettings(it.styleSettings as StyleSettings);

        if (it.studentProfile) {
            setStudentProfile(it.studentProfile as StudentProfile);
        }
        if (it.studentId) {
            const s = students.find((x: { id: string }) => x.id === it.studentId);
            if (s) setActiveStudent(s);
        }
        navigateTo('generator');
        setIsSidebarExpanded(true);
    };

    return { addSavedWorksheet, loadSavedWorksheet };
};
