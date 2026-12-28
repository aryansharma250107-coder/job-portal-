import React, { useCallback, useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { apiRequest, downloadAuthenticatedCsv } from '../../lib/api';
import {
  CategoryBreakdownChart,
  MonthlyTrendsChart,
  PipelineStagesChart,
  StageDoughnutChart,
} from '../charts/AnalyticsCharts';
import { SectionHeader, StatTile } from '../ui/Primitives';
import { CustomUser } from '../../types/models';
import { FeatureVideoBanner } from '../academy/FeatureVideoBanner';

interface AnalyticsData {
  scope: 'platform' | 'company';
  kpis: {
    totalUsers: number;
    totalCompanies: number;
    activeVacancies: number;
    totalApplications: number;
    hiringSuccessRate: number;
    interviewsScheduled: number;
    assessmentsCompleted: number;
    pendingVerifications: number;
  };
  stageCounts: Record<string, number>;
  categoryBreakdown: Array<{ name: string; jobs: number; applications: number }>;
  companyPerformance: Array<{
    id: string;
    name: string;
    openJobs: number;
    applications: number;
    hires: number;
    conversionRate: number;
  }>;
  trends: {
    labels: string[];
    monthlyApplications: number[];
    monthlyRegistrations: number[];
  };
}

export function ReportsView({
  user = null,
  onToast,
}: {
  user?: CustomUser | null;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}) {
  const [data, setData] = useState<AnalyticsData | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<AnalyticsData>('/api/analytics/summary');
      setData(res);
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  }, [onToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCsvExport = async () => {
    try {
      await downloadAuthenticatedCsv('/api/analytics/export-csv', 'smarthire-recruitment-report.csv');
      onToast('success', 'CSV report downloaded.');
    } catch (err) {
      onToast('error', (err as Error).message);
    }
  };

  if (!data) return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6">
      <div className="no-print">
        <SectionHeader
          title="Reports & Recruitment Analytics"
          description={
            data.scope === 'platform'
              ? 'Platform-wide registrations, hiring velocity, category demand, and employer conversion metrics.'
              : 'Company-scoped hiring funnel, vacancy demand, and interview throughput.'
          }
          action={
            <div className="flex items-center gap-2">
              <button
                onClick={handleCsvExport}
                className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV / Excel
              </button>
              <button
                onClick={() => window.print()}
                className="px-3.5 py-2 text-xs font-semibold text-white sh-btn-gradient rounded-lg inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print / PDF Report
              </button>
            </div>
          }
        />
        <div className="mt-4">
          <FeatureVideoBanner videoId="rec-analytics" user={user} />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Active Vacancies" value={data.kpis.activeVacancies} accent="blue" />
        <StatTile label="Total Applications" value={data.kpis.totalApplications} accent="indigo" />
        <StatTile label="Hiring Success Rate" value={`${data.kpis.hiringSuccessRate}%`} sublabel="Selected / Total applications" accent="emerald" />
        <StatTile label="Interviews Scheduled" value={data.kpis.interviewsScheduled} sublabel={`${data.kpis.assessmentsCompleted} assessments completed`} accent="cyan" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6">
          <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display mb-4">Monthly Applications &amp; Registrations</h3>
          <MonthlyTrendsChart
            labels={data.trends.labels}
            applications={data.trends.monthlyApplications}
            registrations={data.trends.monthlyRegistrations}
          />
        </div>
        <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6">
          <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display mb-4">Recruitment Pipeline Stages</h3>
          <PipelineStagesChart stageCounts={data.stageCounts} />
        </div>
        <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6">
          <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display mb-4">Job Category Demand</h3>
          <CategoryBreakdownChart items={data.categoryBreakdown} />
        </div>
        <div className="bg-white dark:bg-[#111C38] border border-slate-200 dark:border-[#203159] rounded-2xl p-6">
          <h3 className="text-sm font-bold text-[#101B3D] dark:text-white font-display mb-4">Pipeline Distribution</h3>
          <StageDoughnutChart stageCounts={data.stageCounts} />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto jc-scroll">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900 font-display">Employer Hiring Performance</h3>
        </div>
        <table className="w-full text-sm text-left min-w-[600px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
            <tr>
              <th className="px-6 py-3">Company</th>
              <th className="px-4 py-3 text-right">Open Roles</th>
              <th className="px-4 py-3 text-right">Applications</th>
              <th className="px-4 py-3 text-right">Selected Hires</th>
              <th className="px-6 py-3 text-right">Conversion Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.companyPerformance.map((cp) => (
              <tr key={cp.id}>
                <td className="px-6 py-3 font-semibold text-slate-900">{cp.name}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{cp.openJobs}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{cp.applications}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">{cp.hires}</td>
                <td className="px-6 py-3 text-right font-mono tabular-nums text-blue-800 font-medium">{cp.conversionRate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
