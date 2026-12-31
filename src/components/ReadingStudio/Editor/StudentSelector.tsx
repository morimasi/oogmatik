
import React from 'react';
import { useStudentStore } from '../../../store/useStudentStore';
import { useReadingStore } from '../../../store/useReadingStore';
import type { Student, StudentProfile } from '../../../types/student';

export const StudentSelector = () => {
    const { students, setActiveStudent: setGlobalActiveStudent } = useStudentStore();
    const { activeStudent, setActiveStudent, config, setConfig } = useReadingStore();

    const handleSelect = (studentId: string) => {
        const student = students.find((s: Student) => s.id === studentId);
        if (student) {
            setActiveStudent(student);
            setGlobalActiveStudent(student);
            setConfig({
                ...config,
                studentId: student.id,
                studentName: student.name,
                gradeLevel: student.grade || config.gradeLevel,
                characterName: student.name.split(' ')[0],
                studentProfile: {
                    diagnosis: student.diagnosis,
                    interests: student.interests,
                    strengths: student.strengths,
                    weaknesses: student.weaknesses
                } as unknown as Partial<StudentProfile>
            });
        } else {
            setActiveStudent(null);
            setGlobalActiveStudent(null);
            setConfig({ ...config, studentId: undefined, studentName: '', studentProfile: undefined });
        }
    };

    return (
        <div className="space-y-2">
            <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block">Öğrenci Seçimi</label>
            <div className="relative">
                <select
                    value={activeStudent?.id || ''}
                    onChange={(e) => handleSelect(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-700/50 rounded-xl p-3 text-xs text-white appearance-none cursor-pointer hover:border-accent/50 transition-colors focus:ring-2 focus:ring-accent/20"
                >
                    <option value="">Serbest Çalışma</option>
                    {students.map((s: Student) => (
                        <option key={s.id} value={s.id}>{s.name} ({s.grade})</option>
                    ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500">
                    <i className="fa-solid fa-chevron-down text-[10px]"></i>
                </div>
            </div>
            {activeStudent && (
                <div className="bg-accent/10 border border-accent/20 rounded-xl p-3 animate-in fade-in duration-300">
                    <p className="text-[10px] text-accent/70 font-bold leading-tight">
                        <i className="fa-solid fa-circle-info mr-2"></i>
                        {activeStudent.name} için kişiselleştirilmiş içerik üretilecek.
                    </p>
                </div>
            )}
        </div>
    );
};
