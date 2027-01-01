import React, { useState } from 'react';
import { AdvancedStudent, SavedWorksheet, SavedAssessment, Curriculum, CurriculumDay } from '../../../types';
import { ActivityAssignment } from '../../../types/assignment';
import { useToastStore } from '../../../store/useToastStore';
import { motion } from 'framer-motion';
import { StudentModal } from '../shared/StudentModal';
import { StudentAGGrid } from '../shared/StudentAGGrid';
import { StudentCard } from '../shared/StudentCard';
import { StudentButton } from '../shared/StudentButton';
import { StudentPremiumCard } from '../shared/StudentPremiumCard';
import { anonymizeStudentId } from '../../../services/aiTelemetryService';
import {
  buildIsolatedDocument,
  downloadFile,
  escapeHtml,
  formatTrDate,
  KVKK_EXPORT_META,
  printHtmlDocument,
} from '../../../services/studentExportService';

interface DashboardModuleProps {
  student: AdvancedStudent;
  assignments: ActivityAssignment[];
  worksheets: SavedWorksheet[];
  assessments: SavedAssessment[];
  curriculums: Curriculum[];
  onNavigateToTab?: (tab: 'overview' | 'materials' | 'assignments' | 'analytics' | 'plans' | 'notes' | 'iep' | 'bep') => void;
}

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  student,
  assignments,
  worksheets,
  assessments,
  curriculums,
  onNavigateToTab,
}: DashboardModuleProps) => {
  const allAssignments = assignments;
  const allWorksheets = worksheets;
  const allAssessments = assessments;
  const allCurriculums = curriculums;

  const completedAssignments = allAssignments.filter((a: ActivityAssignment) => a.status === 'completed').length;
  const inProgressAssignments = allAssignments.filter((a: ActivityAssignment) => a.status === 'in_progress').length;
  const pendingAssignments = allAssignments.filter((a: ActivityAssignment) => a.status === 'pending').length;
  const avgScore = allAssignments.filter((a: ActivityAssignment) => !!a.score).reduce((acc: number, a: ActivityAssignment) => acc + (a.score || 0), 0) / (allAssignments.filter((a: ActivityAssignment) => !!a.score).length || 1);

  const latestAssessment = allAssessments[0];
  const activePlan = allCurriculums[0];
  const planProgress = activePlan
    ? Math.round((activePlan.schedule.filter((d: CurriculumDay) => d.isCompleted).length / activePlan.schedule.length) * 100)
    : 0;

  const iepGoals = student.iep?.goals || [];
  const iepProgress = iepGoals.length > 0
    ? Math.round(iepGoals.reduce((acc: number, g) => acc + (g.progress || 0), 0) / iepGoals.length)
    : 0;

  const [showShareModal, setShowShareModal] = useState(false);

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const todayEnd = todayStart + 24 * 60 * 60 * 1000;
  const dueTodayOrOverdue = allAssignments.filter(a =>
    a.status !== 'completed' && a.status !== 'abandoned' && !!a.dueDate && new Date(a.dueDate).getTime() < todayEnd
  ).length;
  const nextPlanDay = activePlan?.schedule?.find((d: CurriculumDay) => !d.isCompleted);
  const shareSummary = `${student.name} — ${student.grade}\nTamamlanan atama: ${completedAssignments}/${allAssignments.length}\nOrtalama skor: ${Math.round(avgScore)}\nMateryal: ${allWorksheets.length} • Değerlendirme: ${allAssessments.length} • Plan: %${planProgress}`;

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareSummary);
      useToastStore.getState().success('Özet panoya kopyalandı.');
    } catch {
      useToastStore.getState().error('Panoya kopyalanamadı.');
    }
  };

  const handlePrint = () => {
    const studentRef = anonymizeStudentId(student.id);
    const html = buildIsolatedDocument(
      `Öğrenci Özeti — ${studentRef}`,
      `<h1>Öğrenci Özeti</h1>
       <p class="meta">${escapeHtml(studentRef)} &middot; ${escapeHtml(student.grade)} &middot; Tarih: ${escapeHtml(
         formatTrDate(new Date())
       )}</p>
       <table><tbody>
         <tr><th>Tamamlanan Atama</th><td>${completedAssignments}/${allAssignments.length}</td></tr>
         <tr><th>Devam Eden</th><td>${inProgressAssignments}</td></tr>
         <tr><th>Bekleyen</th><td>${pendingAssignments}</td></tr>
         <tr><th>Ortalama Skor</th><td>${Math.round(avgScore)}</td></tr>
         <tr><th>Materyal</th><td>${allWorksheets.length}</td></tr>
         <tr><th>Değerlendirme</th><td>${allAssessments.length}</td></tr>
         <tr><th>Plan İlerlemesi</th><td>%${planProgress}</td></tr>
       </tbody></table>`
    );
    const ok = printHtmlDocument(html);
    if (!ok) useToastStore.getState().error('Yazdırma başlatılamadı.');
  };

  const handleDownload = () => {
    const studentRef = anonymizeStudentId(student.id);
    const data = {
      generatedAt: new Date().toISOString(),
      studentRef,
      kvkk: KVKK_EXPORT_META,
      summary: {
        totalAssignments: allAssignments.length,
        completed: completedAssignments,
        inProgress: inProgressAssignments,
        pending: pendingAssignments,
        avgScore: Math.round(avgScore),
        totalMaterials: allWorksheets.length,
        totalAssessments: allAssessments.length,
        planProgress,
      },
    };
    const ok = downloadFile(
      `dashboard-ozet-${studentRef}.json`,
      JSON.stringify(data, null, 2),
      'application/json;charset=utf-8'
    );
    if (ok) useToastStore.getState().success('Anonim özet indirildi.');
    else useToastStore.getState().error('İndirme bu ortamda desteklenmiyor.');
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-sm tracking-tight text-[var(--text-primary)] uppercase">Genel Bakış</h3>
          <p className="text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-widest mt-0.5">
            {student.name} — {student.grade}
          </p>
        </div>
        <div className="flex gap-1.5">
          <StudentButton onClick={handlePrint} variant="outline" size="sm" icon="fa-print">
            Yazdır
          </StudentButton>
          <button onClick={handleDownload} className="w-7 h-7 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-color)] hover:border-[var(--accent-color)] transition-all" title="İndir">
            <i className="fa-solid fa-download text-[11px]"></i>
          </button>
          <button onClick={() => setShowShareModal(true)} className="w-7 h-7 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-color)] hover:border-[var(--accent-color)] transition-all" title="Paylaş">
            <i className="fa-solid fa-share-nodes text-[11px]"></i>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Tamamlanan', value: completedAssignments, icon: 'fa-check-circle', color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'Devam Eden', value: inProgressAssignments, icon: 'fa-spinner', color: 'text-amber-500', bg: 'bg-amber-500/10' },
          { label: 'Bekleyen', value: pendingAssignments, icon: 'fa-clock', color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: 'BEP Gelişim', value: `%${iepProgress}`, icon: 'fa-bullseye', color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
          { label: 'Ort. Skor', value: `${Math.round(avgScore)}`, icon: 'fa-chart-line', color: 'text-purple-500', bg: 'bg-purple-500/10' },
        ].map((stat, i) => (
          <div key={i} className="bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-3 transition-all hover:border-[var(--accent-color)]/30">
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-6 h-6 ${stat.bg} ${stat.color} rounded-lg flex items-center justify-center`}>
                <i className={`fa-solid ${stat.icon} text-[11px]`}></i>
              </div>
              <span className="text-[11px] font-black text-[var(--text-muted)] uppercase tracking-widest">{stat.label}</span>
            </div>
            <p className="text-lg font-black text-[var(--text-primary)] leading-none">{stat.value}</p>
        </div>
        ))}
      </div>

      {/* Premium KPI (hafif, framer-motion + Tailwind) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="rounded-xl p-4 bg-[var(--bg-paper)] border border-[var(--border-color)] shadow-sm"
      >
        <p className="text-[11px] font-black text-[var(--text-muted)] uppercase tracking-widest">Ortalama Skor</p>
        <p className="text-2xl font-black text-[var(--text-primary)] mt-1">{Math.round(avgScore)}</p>
        <div className="mt-2 h-2 w-full rounded-full bg-[var(--bg-secondary)] overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, Math.round(avgScore))}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="h-full rounded-full bg-[var(--accent-color)]"
          />
        </div>
      </motion.div>
      
      {/* Atama Tablosu (hafif tablo) */}
      <div className="bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-4 mb-4">
        <h4 className="font-bold text-xs text-[var(--text-primary)] uppercase tracking-tight mb-2">
          <i className="fa-solid fa-table text-[var(--accent-color)] text-xs"></i>
          Atama Tablosu (AG Grid)
        </h4>
        <StudentAGGrid
          data={allAssignments}
          columns={[
            { field: 'id', headerName: 'ID', width: 100 },
            { field: 'status', headerName: 'Durum', width: 120 },
            { field: 'score', headerName: 'Skor', width: 80 },
            { field: 'dueDate', headerName: 'Tarih', width: 120 },
          ]}
        />
      </div>

      {/* Bugün bloğu */}
      <StudentCard title="Bugün" icon="fa-sun" elevated>
        <h4 className="font-bold text-xs text-[var(--text-primary)] uppercase tracking-tight mb-3 flex items-center gap-2">
          <i className="fa-solid fa-sun text-[var(--accent-color)] text-xs"></i>
          Bugün
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3 bg-[var(--bg-secondary)] rounded-xl">
            <span className="block text-[11px] font-medium text-[var(--text-muted)] uppercase">Gecikmiş / Bugün Atama</span>
            <span className={`text-lg font-black ${dueTodayOrOverdue > 0 ? 'text-rose-500' : 'text-[var(--text-primary)]'}`}>{dueTodayOrOverdue}</span>
          </div>
          <div className="p-3 bg-[var(--bg-secondary)] rounded-xl">
            <span className="block text-[11px] font-medium text-[var(--text-muted)] uppercase">Sıradaki Plan Günü</span>
            <span className="text-[12px] font-bold text-[var(--text-primary)] line-clamp-1">
              {nextPlanDay ? `${nextPlanDay.day}. Gün — ${nextPlanDay.focus}` : 'Planlanmış gün yok'}
            </span>
          </div>
          <div className="p-3 bg-[var(--bg-secondary)] rounded-xl">
            <span className="block text-[11px] font-medium text-[var(--text-muted)] uppercase">Son Değerlendirme</span>
            <span className="text-[12px] font-bold text-[var(--text-primary)]">
              {latestAssessment ? new Date(latestAssessment.createdAt).toLocaleDateString('tr-TR') : 'Değerlendirme yok'}
            </span>
          </div>
        </div>
      </StudentCard>

      {/* AI Neuro-Pedagogical Insight Widget */}
      <div className="bg-gradient-to-br from-indigo-500/5 to-purple-500/5 border border-indigo-500/10 rounded-2xl p-4 flex items-center gap-4 relative overflow-hidden group">
        <div className="absolute -right-6 -top-6 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shrink-0">
          <i className="fa-solid fa-sparkles text-sm"></i>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-black text-indigo-500 uppercase tracking-widest">Nöro-Pedagojik Strateji</span>
            <span className="w-1 h-1 rounded-full bg-zinc-300"></span>
            <span className="text-[11px] font-medium text-zinc-400 uppercase">AI Analiz Önerisi</span>
          </div>
          <p className="text-[11px] font-bold text-[var(--text-primary)] leading-relaxed italic">
            "{(student.aiProfile && student.aiProfile.recommendedActivities?.[0]) || 'Öğrencinin görsel işlemleme kapasitesini artırmak için materyallerde yüksek kontrastlı renkler ve Lexend fontu tercih ediniz.'}"
          </p>
        </div>
        <div className="hidden md:flex flex-col items-end gap-1 shrink-0">
          <span className="text-[11px] font-black text-zinc-400 uppercase">Güven Oranı</span>
          <div className="flex gap-0.5">
            {[1, 2, 3, 4, 5].map(s => (
              <div key={s} className={`w-1.5 h-1.5 rounded-full ${s <= 4 ? 'bg-indigo-500' : 'bg-zinc-200'}`}></div>
            ))}
          </div>
        </div>
      </div>

      {/* Premium Strateji Kartı */}
      <StudentPremiumCard title="Nöro-Pedagojik Strateji" subtitle="AI Analiz Önerisi" gradient='from-emerald-500/10 to-green-500/10' delay={100}>
        {(student.aiProfile && student.aiProfile.recommendedActivities?.[0]) || 'Öğrencinin görsel işlemleme kapasitesini artırmak için Lexend fontu ve yüksek kontrastlı renkler tercih ediniz.'}
      </StudentPremiumCard>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Quick Performance */}
        <div className="bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-4">
          <h4 className="font-bold text-xs text-[var(--text-primary)] uppercase tracking-tight mb-3 flex items-center gap-2">
            <i className="fa-solid fa-brain text-[var(--accent-color)] text-xs"></i>
            Son Değerlendirme
          </h4>
          {latestAssessment ? (
            <div className="space-y-2.5">
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">{(latestAssessment.report?.overallSummary || '').slice(0, 120)}...</p>
              <div className="grid grid-cols-3 gap-2">
                {(latestAssessment.report?.chartData || []).slice(0, 6).map((d, i: number) => (
                  <div key={i} className="text-center">
                    <div className="relative w-11 h-11 mx-auto mb-1">
                      <svg className="w-full h-full -rotate-90">
                        <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3" className="text-[var(--bg-secondary)]" />
                        <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray={100} strokeDashoffset={100 - d.value} strokeLinecap="round" className="text-[var(--accent-color)]" />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[var(--text-primary)]">{d.value}</span>
                    </div>
                    <span className="text-[11px] font-medium text-[var(--text-muted)] uppercase">{d.label}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-[var(--text-muted)]">Değerlendirme verisi yok.</p>
          )}
        </div>

        {/* Active Plan Progress */}
        <div className="bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-4">
          <h4 className="font-bold text-xs text-[var(--text-primary)] uppercase tracking-tight mb-3 flex items-center gap-2">
            <i className="fa-solid fa-map-location-dot text-[var(--accent-color)] text-xs"></i>
            Aktif Plan
          </h4>
          {activePlan ? (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">{new Date(activePlan.startDate).toLocaleDateString('tr-TR')} Dönemi</span>
                <span className="text-[11px] font-bold text-[var(--accent-color)] bg-[var(--accent-muted)] px-2 py-0.5 rounded-full">%{planProgress}</span>
              </div>
              <div className="w-full bg-[var(--bg-secondary)] rounded-full h-2 overflow-hidden">
                <div className="bg-gradient-to-r from-[var(--accent-color)] to-emerald-500 h-full rounded-full transition-all" style={{ width: `${planProgress}%` }}></div>
              </div>
              <div className="space-y-1.5">
                {(activePlan.goals || []).slice(0, 3).map((g: string, i: number) => (
                  <div key={i} className="flex items-start gap-2">
                    <i className={`fa-solid ${i < activePlan.schedule.filter((d: CurriculumDay) => d.isCompleted).length ? 'fa-check text-emerald-500' : 'fa-circle text-[var(--text-muted)]'} text-[11px] mt-0.5`}></i>
                    <span className="text-[11px] text-[var(--text-secondary)]">{g}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-[var(--text-muted)]">Aktif plan yok.</p>
          )}

          {iepGoals.length > 0 && (
            <div className="mt-4 pt-4 border-t border-[var(--border-color)]">
              <h5 className="text-[11px] font-black text-[var(--text-muted)] uppercase tracking-widest mb-2">BEP Hedefleri</h5>
              <div className="space-y-3">
                {(iepGoals || []).slice(0, 2).map((goal) => (
                  <div key={goal.id}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[11px] font-bold text-[var(--text-primary)] truncate">{goal.title}</span>
                      <span className="text-[11px] font-black text-[var(--accent-color)]">%{goal.progress}</span>
                    </div>
                    <div className="w-full bg-[var(--bg-secondary)] rounded-full h-1 overflow-hidden">
                      <div className="bg-[var(--accent-color)] h-full" style={{ width: `${goal.progress}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Materials */}
      <div 
        className="bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-4 cursor-pointer hover:border-[var(--accent-color)]/30 transition-all"
        onClick={() => onNavigateToTab?.('materials')}
      >
        <h4 className="font-bold text-xs text-[var(--text-primary)] uppercase tracking-tight mb-3 flex items-center gap-2">
          <i className="fa-solid fa-scroll text-[var(--accent-color)] text-xs"></i>
          Son Materyaller
          <i className="fa-solid fa-chevron-right text-[var(--text-muted)] text-[11px] ml-auto"></i>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {[...allWorksheets].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6).map((ws: SavedWorksheet) => (
            <div key={ws.id} className="flex items-center gap-2 p-2 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border-color)]/50 hover:border-[var(--accent-color)]/30 transition-all">
              <div className="w-7 h-7 bg-[var(--accent-muted)] text-[var(--accent-color)] rounded-lg flex items-center justify-center shrink-0">
                <i className={`fa-solid ${ws.icon} text-[11px]`}></i>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[var(--text-primary)] uppercase truncate">{ws.name}</p>
                <p className="text-[11px] text-[var(--text-muted)]">{new Date(ws.createdAt).toLocaleDateString('tr-TR')}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Upcoming Assignments */}
      <div 
        className="bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-4 cursor-pointer hover:border-[var(--accent-color)]/30 transition-all"
        onClick={() => onNavigateToTab?.('assignments')}
      >
        <h4 className="font-bold text-xs text-[var(--text-primary)] uppercase tracking-tight mb-3 flex items-center gap-2">
          <i className="fa-solid fa-calendar-check text-[var(--accent-color)] text-xs"></i>
          Yaklaşan Görevler
          <i className="fa-solid fa-chevron-right text-[var(--text-muted)] text-[11px] ml-auto"></i>
        </h4>
        <div className="space-y-2">
          {allAssignments.filter((a: ActivityAssignment) => a.status !== 'completed').slice(0, 4).map((a: ActivityAssignment) => (
            <div key={a.id} className="flex items-center justify-between p-2 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border-color)]/50">
              <div className="flex items-center gap-2 min-w-0">
                <div className={`w-2 h-2 rounded-full shrink-0 ${a.status === 'in_progress' ? 'bg-amber-500 animate-pulse' : 'bg-blue-500'}`}></div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[var(--text-primary)] uppercase truncate">#{(a.worksheetId || a.id || '').slice(0, 6)}</p>
                </div>
              </div>
              {a.dueDate && (
                <span className="text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap ml-2">{new Date(a.dueDate).toLocaleDateString('tr-TR')}</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Share Modal */}
      <StudentModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        title="Paylaş"
        subtitle="Öğrenci özeti"
        icon="fa-solid fa-share-nodes"
        size="sm"
      >
        <div className="space-y-2">
          <button
            onClick={() => {
              window.location.href = `mailto:?subject=${encodeURIComponent(`${student.name} Dashboard Özeti`)}&body=${encodeURIComponent(shareSummary)}`;
            }}
            className="w-full flex items-center gap-3 p-3 bg-[var(--bg-secondary)] rounded-xl hover:bg-[var(--accent-muted)] transition-all text-left"
          >
            <i className="fa-solid fa-envelope text-[var(--accent-color)] text-sm"></i>
            <span className="text-[12px] font-bold text-[var(--text-primary)]">E-posta ile Paylaş</span>
          </button>
          <button
            onClick={handleCopyShare}
            className="w-full flex items-center gap-3 p-3 bg-[var(--bg-secondary)] rounded-xl hover:bg-[var(--accent-muted)] transition-all text-left"
          >
            <i className="fa-solid fa-link text-[var(--accent-color)] text-sm"></i>
            <span className="text-[12px] font-bold text-[var(--text-primary)]">Özeti Kopyala</span>
          </button>
          <button
            onClick={() => { handleDownload(); setShowShareModal(false); useToastStore.getState().success('Dashboard özeti indirildi.'); }}
            className="w-full flex items-center gap-3 p-3 bg-[var(--bg-secondary)] rounded-xl hover:bg-[var(--accent-muted)] transition-all text-left"
          >
            <i className="fa-solid fa-file-arrow-down text-[var(--accent-color)] text-sm"></i>
            <span className="text-[12px] font-bold text-[var(--text-primary)]">Özeti İndir (JSON)</span>
          </button>
        </div>
      </StudentModal>
    </div>
  );
};
