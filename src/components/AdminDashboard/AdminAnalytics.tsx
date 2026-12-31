import React, { useMemo } from 'react';
import { ActivityStats } from '../../types';
import { AdminStatCard } from '../../types/admin';
import { useAdminStats } from '../../hooks/useAdminStats';

interface AdminAnalyticsProps {
  stats: ActivityStats[];
  totalUsers: number;
}

// --- MICRO COMPONENTS ---

const Sparkline = ({ data, color }: { data: number[]; color: string }) => {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  const width = 120;
  const height = 40;
  const step = width / (data.length - 1);

  const points = data
    .map((val, i) => {
      const x = i * step;
      const y = height - ((val - min) / range) * height;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg width={width} height={height} className="overflow-visible" aria-hidden="true">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={(data.length - 1) * step}
        cy={height - ((data[data.length - 1] - min) / range) * height}
        r="3"
        fill={color}
      />
    </svg>
  );
};

const StatCard: React.FC<{ item: AdminStatCard }> = ({ item }) => (
  <div className="bg-[var(--bg-paper)] p-6 rounded-[2rem] border border-[var(--border-color)] shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden group">
    <div className="flex justify-between items-start mb-4 relative z-10">
      <div>
        <p className="text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-widest mb-1">
          {item.label}
        </p>
        <h3 className="text-3xl font-black text-[var(--text-primary)] tracking-tight tabular-nums">
          {item.value}
        </h3>
      </div>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${item.color}`}>
        <i className={item.icon}></i>
      </div>
    </div>

    <div className="flex items-end justify-between relative z-10">
      {item.trend && (
        <div className="flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg text-[var(--text-secondary)] bg-[var(--bg-secondary)]">
          {item.trend}
        </div>
      )}
      {item.chartData && (
        <div className="opacity-70 group-hover:opacity-100 transition-opacity">
          <Sparkline data={item.chartData} color="var(--accent-color)" />
        </div>
      )}
    </div>

    <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-gradient-to-br from-zinc-100 to-transparent dark:from-zinc-700/30 rounded-full opacity-50 z-0 pointer-events-none"></div>
  </div>
);

const UsageBarChart = ({ data }: { data: { label: string; value: number; color: string }[] }) => {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-xs font-bold text-[var(--text-muted)]">
        Henüz üretim kaydı yok.
      </div>
    );
  }

  return (
    <div className="w-full h-64 flex items-end justify-between gap-2 md:gap-4 mt-6">
      {data.map((item, i) => (
        <div key={i} className="flex-1 flex flex-col items-center group relative" title={item.label}>
          <div className="absolute bottom-full mb-2 bg-zinc-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
            {item.value} Üretim
          </div>
          <div
            className="w-full rounded-t-lg relative overflow-hidden transition-all duration-500 hover:opacity-80"
            style={{
              height: `${(item.value / maxVal) * 100}%`,
              backgroundColor: 'var(--accent-muted)',
            }}
          >
            <div className={`absolute bottom-0 left-0 w-full h-1 ${item.color}`}></div>
            <div className="w-full h-full" style={{ opacity: 0.25, backgroundColor: 'var(--accent-color)' }}></div>
          </div>
          <span className="text-[10px] font-bold text-[var(--text-muted)] mt-2 uppercase tracking-wide truncate w-full text-center">
            {item.label.substring(0, 12)}
          </span>
        </div>
      ))}
    </div>
  );
};

const DailyTrendChart = ({ data }: { data: { date: string; value: number }[] }) => {
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  if (data.length === 0) return null;

  return (
    <div className="w-full h-40 flex items-end gap-1 mt-4" aria-label="Son 14 günlük çalışma üretimi">
      {data.map((entry) => (
        <div
          key={entry.date}
          className="flex-1 rounded-t"
          style={{
            height: `${Math.max((entry.value / maxVal) * 100, entry.value > 0 ? 4 : 2)}%`,
            backgroundColor: 'var(--accent-color)',
            opacity: entry.value > 0 ? 0.8 : 0.15,
          }}
          title={`${entry.date}: ${entry.value} çalışma`}
        />
      ))}
    </div>
  );
};

export const AdminAnalytics: React.FC<AdminAnalyticsProps> = ({ stats, totalUsers }) => {
  const {
    stats: worksheetStats,
    productionTrend,
    worksheetAnalytics,
    categoryBreakdown,
    loading,
    error,
    lastUpdatedAt,
  } = useAdminStats();

  const totalGenerations = stats.reduce((acc, curr) => acc + (curr.generationCount || 0), 0);
  const avgTime = stats.length > 0
    ? Math.round(stats.reduce((a, b) => a + (b.avgCompletionTime || 0), 0) / stats.length)
    : 0;

  const trendValues = useMemo(
    () => productionTrend.map((entry) => entry.value),
    [productionTrend]
  );

  const metrics: AdminStatCard[] = [
    {
      label: 'Toplam Kullanıcı',
      value: totalUsers,
      trend: worksheetStats ? `${worksheetStats.activeUsers} aktif` : undefined,
      icon: 'fa-users',
      color: 'bg-blue-100 text-blue-600',
    },
    {
      label: 'Üretilen İçerik',
      value: totalGenerations,
      trend: worksheetStats ? `${worksheetStats.totalWorksheets} kayıtlı çalışma` : undefined,
      icon: 'fa-wand-magic-sparkles',
      color: 'bg-purple-100 text-purple-600',
    },
    {
      label: 'Ort. Süre (dk)',
      value: avgTime,
      trend: `${stats.length} etkinlik`,
      icon: 'fa-clock',
      color: 'bg-amber-100 text-amber-600',
    },
    {
      label: 'Bugün Üretilen',
      value: worksheetStats?.exportsToday ?? 0,
      trend: worksheetStats ? `Son 7 gün: ${worksheetStats.exportsThisWeek ?? 0}` : undefined,
      icon: 'fa-check-circle',
      color: 'bg-emerald-100 text-emerald-600',
      chartData: trendValues.length >= 2 ? trendValues : undefined,
    },
  ];

  const topActivities = useMemo(
    () => [...stats].sort((a, b) => b.generationCount - a.generationCount).slice(0, 7),
    [stats]
  );

  const chartData = topActivities.map((act, i) => ({
    label: act.title || act.activityId,
    value: act.generationCount,
    color: i % 2 === 0 ? 'bg-[var(--accent-color)]' : 'bg-[var(--accent-hover)]',
  }));

  const totalProduced = worksheetAnalytics.reduce((sum, entry) => sum + entry.count, 0);

  const handleExportReport = () => {
    const report = {
      exportedAt: new Date().toISOString(),
      totalUsers,
      metricsByActivity: stats,
      worksheetStats,
      productionTrend,
      categoryBreakdown,
      topWorksheets: worksheetAnalytics.slice(0, 50),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `platform-raporu-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-end gap-4">
        <div>
          <h2 className="text-2xl font-black text-[var(--text-primary)]">Platform Özeti</h2>
          <p className="text-[var(--text-muted)] text-sm">
            Gerçek kayıtlar · activity_stats ve saved_worksheets koleksiyonları
            {lastUpdatedAt ? ` · son güncelleme ${new Date(lastUpdatedAt).toLocaleTimeString('tr-TR')}` : ''}
          </p>
        </div>
        <button
          onClick={handleExportReport}
          className="px-4 py-2.5 rounded-xl bg-[var(--accent-color)] text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 hover:opacity-90 transition-all"
        >
          <i className="fa-solid fa-file-export" /> Raporu İndir
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-4 py-3 text-xs font-bold">
          Analitik veriler yüklenemedi: {error}
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metrics.map((m, i) => (
          <StatCard key={i} item={m} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Usage Chart */}
        <div className="lg:col-span-2 bg-[var(--bg-paper)] p-8 rounded-3xl border border-[var(--border-color)] shadow-sm relative overflow-hidden">
          <h3 className="font-bold text-[var(--text-primary)]">En Popüler Etkinlikler</h3>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">activity_stats üretim sayılarına göre</p>
          <UsageBarChart data={chartData} />
        </div>

        {/* Daily Production Trend */}
        <div className="bg-[var(--bg-paper)] p-8 rounded-3xl border border-[var(--border-color)] shadow-sm">
          <h3 className="font-bold text-[var(--text-primary)]">Günlük Üretim (14 gün)</h3>
          <p className="text-[10px] text-[var(--text-muted)] mt-1">saved_worksheets kayıt tarihine göre</p>
          {loading ? (
            <div className="h-40 flex items-center justify-center text-xs text-[var(--text-muted)]">Yükleniyor...</div>
          ) : (
            <DailyTrendChart data={productionTrend} />
          )}
        </div>
      </div>

      {/* Category Distribution */}
      <div className="bg-[var(--bg-paper)] p-8 rounded-3xl border border-[var(--border-color)] shadow-sm">
        <h3 className="font-bold text-[var(--text-primary)] mb-4">Kategori Dağılımı</h3>
        {categoryBreakdown.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">Henüz kayıtlı çalışma yok.</p>
        ) : (
          <div className="space-y-3">
            {categoryBreakdown.map((slice) => {
              const percent = totalProduced > 0 ? Math.round((slice.count / totalProduced) * 100) : 0;
              return (
                <div key={slice.title}>
                  <div className="flex justify-between text-[11px] font-bold mb-1">
                    <span className="text-[var(--text-secondary)]">{slice.title}</span>
                    <span className="text-[var(--text-muted)]">{slice.count} · %{percent}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${percent}%`, background: 'var(--accent-color)' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
