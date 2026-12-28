import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { useTheme } from '../../lib/theme';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

const BASE_FONT = {
  family: '"Public Sans", system-ui, sans-serif',
  size: 12,
};

function useChartPalette() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  return {
    isDark,
    grid: isDark ? 'rgba(148, 163, 184, 0.12)' : '#F1F5F9',
    tick: isDark ? '#94A3B8' : '#64748B',
    legend: isDark ? '#CBD5E1' : '#475569',
    borderCard: isDark ? '#111C38' : '#FFFFFF',
  };
}

export function MonthlyTrendsChart({
  labels,
  applications,
  registrations,
}: {
  labels: string[];
  applications: number[];
  registrations: number[];
}) {
  const p = useChartPalette();
  return (
    <div className="h-64 w-full">
      <Line
        data={{
          labels,
          datasets: [
            {
              label: 'Applications',
              data: applications,
              borderColor: '#4169E1',
              backgroundColor: 'rgba(65, 105, 225, 0.14)',
              fill: true,
              tension: 0.38,
              pointRadius: 3.5,
              pointHoverRadius: 5,
              pointBackgroundColor: '#4169E1',
              borderWidth: 2.2,
            },
            {
              label: 'User Registrations',
              data: registrations,
              borderColor: p.isDark ? '#22D3EE' : '#101B3D',
              backgroundColor: 'rgba(34, 211, 238, 0.06)',
              fill: false,
              borderDash: [5, 5],
              tension: 0.38,
              pointRadius: 3,
              pointBackgroundColor: p.isDark ? '#22D3EE' : '#101B3D',
              borderWidth: 2,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { boxWidth: 10, usePointStyle: true, font: BASE_FONT, color: p.legend, padding: 16 },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: BASE_FONT, color: p.tick },
            },
            y: {
              beginAtZero: true,
              grid: { color: p.grid },
              ticks: { font: BASE_FONT, color: p.tick, precision: 0 },
            },
          },
        }}
      />
    </div>
  );
}

export function PipelineStagesChart({ stageCounts }: { stageCounts: Record<string, number> }) {
  const p = useChartPalette();
  const labels = Object.keys(stageCounts);
  const values = Object.values(stageCounts);
  return (
    <div className="h-64 w-full">
      <Bar
        data={{
          labels,
          datasets: [
            {
              label: 'Candidates',
              data: values,
              backgroundColor: ['#94A3B8', '#64748B', '#4169E1', '#22D3EE', '#6366F1', '#10B981', '#EF4444'],
              borderRadius: 7,
              maxBarThickness: 36,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: BASE_FONT, color: p.tick },
            },
            y: {
              beginAtZero: true,
              grid: { color: p.grid },
              ticks: { font: BASE_FONT, color: p.tick, precision: 0 },
            },
          },
        }}
      />
    </div>
  );
}

export function CategoryBreakdownChart({
  items,
}: {
  items: Array<{ name: string; jobs: number; applications: number }>;
}) {
  const p = useChartPalette();
  const filtered = items.filter((i) => i.jobs > 0 || i.applications > 0);
  return (
    <div className="h-64 w-full">
      <Bar
        data={{
          labels: filtered.map((i) => i.name),
          datasets: [
            {
              label: 'Open Vacancies',
              data: filtered.map((i) => i.jobs),
              backgroundColor: p.isDark ? '#6366F1' : '#101B3D',
              borderRadius: 5,
            },
            {
              label: 'Applications',
              data: filtered.map((i) => i.applications),
              backgroundColor: '#4169E1',
              borderRadius: 5,
            },
          ],
        }}
        options={{
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { boxWidth: 10, usePointStyle: true, font: BASE_FONT, color: p.legend },
            },
          },
          scales: {
            x: {
              beginAtZero: true,
              grid: { color: p.grid },
              ticks: { font: BASE_FONT, color: p.tick, precision: 0 },
            },
            y: {
              grid: { display: false },
              ticks: { font: BASE_FONT, color: p.tick },
            },
          },
        }}
      />
    </div>
  );
}

export function StageDoughnutChart({ stageCounts }: { stageCounts: Record<string, number> }) {
  const p = useChartPalette();
  return (
    <div className="h-60 w-full flex items-center justify-center">
      <Doughnut
        data={{
          labels: Object.keys(stageCounts),
          datasets: [
            {
              data: Object.values(stageCounts),
              backgroundColor: ['#94A3B8', '#64748B', '#4169E1', '#22D3EE', '#6366F1', '#10B981', '#EF4444'],
              borderWidth: 2,
              borderColor: p.borderCard,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: {
              position: 'right',
              labels: { boxWidth: 10, usePointStyle: true, font: BASE_FONT, color: p.legend, padding: 12 },
            },
          },
        }}
      />
    </div>
  );
}
