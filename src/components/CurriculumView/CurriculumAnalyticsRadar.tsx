import React, { useMemo } from 'react';
import {
    Radar,
    RadarChart,
    PolarGrid,
    PolarAngleAxis,
    PolarRadiusAxis,
    ResponsiveContainer,
    Tooltip,
} from 'recharts';
import type { Curriculum } from '../../types';
import { getActivityDomain } from '../../services/curriculumService';

interface CurriculumAnalyticsRadarProps {
    curriculum: Curriculum;
}

const DOMAIN_LABELS: Record<string, string> = {
    reading: 'Okuma & Dil',
    math: 'Matematik & Mantık',
    visual: 'Görsel Algı',
    attention: 'Dikkat & Bellek',
    general: 'Genel Beceriler',
};

export const CurriculumAnalyticsRadar: React.FC<CurriculumAnalyticsRadarProps> = ({ curriculum }) => {
    const data = useMemo(() => {
        const totals: Record<string, { total: number; completed: number }> = {
            reading: { total: 0, completed: 0 },
            math: { total: 0, completed: 0 },
            visual: { total: 0, completed: 0 },
            attention: { total: 0, completed: 0 },
            general: { total: 0, completed: 0 },
        };

        for (const day of curriculum.schedule) {
            for (const act of day.activities) {
                const domain = getActivityDomain(act.activityId);
                totals[domain].total += 1;
                if (act.status === 'completed') {
                    totals[domain].completed += 1;
                }
            }
        }

        return Object.entries(totals).map(([key, val]) => ({
            domain: DOMAIN_LABELS[key] ?? key,
            planlanan: val.total * 20,
            tamamlanan: val.completed * 20,
        }));
    }, [curriculum]);

    return (
        <div className="w-full h-[320px] rounded-[2rem] border border-white/15 bg-slate-900/60 backdrop-blur-xl p-4">
            <h4 className="text-sm font-semibold text-slate-200 mb-2 font-['Lexend']">
                SMART Alan Bazlı İlerleme Radarı
            </h4>
            <ResponsiveContainer width="100%" height="90%">
                <RadarChart cx="50%" cy="50%" outerRadius="72%" data={data}>
                    <PolarGrid stroke="rgba(148,163,184,0.25)" />
                    <PolarAngleAxis dataKey="domain" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar
                        name="Planlanan"
                        dataKey="planlanan"
                        stroke="#6366F1"
                        fill="#6366F1"
                        fillOpacity={0.25}
                    />
                    <Radar
                        name="Tamamlanan"
                        dataKey="tamamlanan"
                        stroke="#0D9488"
                        fill="#0D9488"
                        fillOpacity={0.55}
                    />
                    <Tooltip />
                </RadarChart>
            </ResponsiveContainer>
        </div>
    );
};
