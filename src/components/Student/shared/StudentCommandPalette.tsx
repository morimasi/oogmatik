import React, { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { Search, User, FileText, BarChart3, BookOpen, StickyNote } from 'lucide-react';
import type { Student } from '../../../types/student';
import type { StudentDashboardTab } from '../dashboard/StudentTabNavigation';

interface StudentCommandPaletteProps {
  students: Student[];
  onSelectStudent: (student: Student) => void;
  onNavigateTab: (tab: StudentDashboardTab) => void;
}

/**
 * Ctrl+K / Cmd+K ile açılan hızlı öğrenci arama ve aksiyon komut paleti.
 */
export const StudentCommandPalette: React.FC<StudentCommandPaletteProps> = ({
  students,
  onSelectStudent,
  onNavigateTab,
}) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-slate-950/50 backdrop-blur-sm font-['Lexend',sans-serif]"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Öğrenci ve Modül Ara">
          <div className="flex items-center border-b border-slate-200 dark:border-slate-800 px-3">
            <Search className="w-4 h-4 text-slate-400 mr-2" />
            <Command.Input
              autoFocus
              placeholder="Öğrenci adı veya sekme ara (ESC ile kapat)..."
              className="w-full py-3 text-sm bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none"
            />
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2 space-y-1">
            <Command.Empty className="py-6 text-center text-sm text-slate-500">
              Sonuç bulunamadı.
            </Command.Empty>

            <Command.Group
              heading="Hızlı Sekme Geçişi"
              className="text-xs font-semibold text-slate-400 px-2 py-1"
            >
              <Command.Item
                onSelect={() => {
                  onNavigateTab('bep');
                  setOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-2 text-sm rounded-xl cursor-pointer text-slate-700 dark:text-slate-200 aria-selected:bg-indigo-50 dark:aria-selected:bg-indigo-950/50"
              >
                <FileText className="w-4 h-4 text-indigo-500" />
                BEP Hedefleri & Planlama
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onNavigateTab('analytics');
                  setOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-2 text-sm rounded-xl cursor-pointer text-slate-700 dark:text-slate-200 aria-selected:bg-indigo-50 dark:aria-selected:bg-indigo-950/50"
              >
                <BarChart3 className="w-4 h-4 text-teal-500" />
                Gelişim Analitiği
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onNavigateTab('notes');
                  setOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-2 text-sm rounded-xl cursor-pointer text-slate-700 dark:text-slate-200 aria-selected:bg-indigo-50 dark:aria-selected:bg-indigo-950/50"
              >
                <StickyNote className="w-4 h-4 text-amber-500" />
                Klinik Notlar
              </Command.Item>
              <Command.Item
                onSelect={() => {
                  onNavigateTab('assignments');
                  setOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-2 text-sm rounded-xl cursor-pointer text-slate-700 dark:text-slate-200 aria-selected:bg-indigo-50 dark:aria-selected:bg-indigo-950/50"
              >
                <BookOpen className="w-4 h-4 text-rose-500" />
                Ödevler & Materyaller
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading="Öğrenciler"
              className="text-xs font-semibold text-slate-400 px-2 py-1"
            >
              {students.map((student) => (
                <Command.Item
                  key={student.id}
                  value={`${student.name} ${student.grade || ''}`}
                  onSelect={() => {
                    onSelectStudent(student);
                    setOpen(false);
                  }}
                  className="flex items-center justify-between px-3 py-2 text-sm rounded-xl cursor-pointer text-slate-700 dark:text-slate-200 aria-selected:bg-indigo-50 dark:aria-selected:bg-indigo-950/50"
                >
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-slate-400" />
                    <span>{student.name}</span>
                  </div>
                  {student.grade && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                      {student.grade}
                    </span>
                  )}
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
};
