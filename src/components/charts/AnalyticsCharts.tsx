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

export function MonthlyTrendsChart({
  labels,
  applications,
  registrations,
}: {
  labels: string[];
  applications: number[];
  registrations: number[];
}) {
  return (
    <div className="h-64 w-full">
      <Line
        data={{
          labels,
          datasets: [
            {
              label: 'Applications',
              data: applications,
              borderColor: '#1D4ED8',
              backgroundColor: 'rgba(29, 78, 216, 0.08)',
              fill: true,
              tension: 0.35,
              pointRadius: 3,
              pointBackgroundColor: '#1D4ED8',
            },
            {
              label: 'User Registrations',
              data: registrations,
              borderColor: '#0F172A',
              backgroundColor: 'rgba(15, 23, 42, 0.04)',
              fill: false,
              borderDash: [4, 4],
              tension: 0.35,
              pointRadius: 3,
              pointBackgroundColor: '#0F172A',
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { boxWidth: 12, font: BASE_FONT, color: '#475569' },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: BASE_FONT, color: '#64748B' },
            },
            y: {
              beginAtZero: true,
              grid: { color: '#F1F5F9' },
              ticks: { font: BASE_FONT, color: '#64748B', precision: 0 },
            },
          },
        }}
      />
    </div>
  );
}

export function PipelineStagesChart({ stageCounts }: { stageCounts: Record<string, number> }) {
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
              backgroundColor: ['#94A3B8', '#64748B', '#2563EB', '#1D4ED8', '#16A34A', '#DC2626'],
              borderRadius: 6,
              maxBarThickness: 38,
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
              ticks: { font: BASE_FONT, color: '#475569' },
            },
            y: {
              beginAtZero: true,
              grid: { color: '#F1F5F9' },
              ticks: { font: BASE_FONT, color: '#64748B', precision: 0 },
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
              backgroundColor: '#0F172A',
              borderRadius: 4,
            },
            {
              label: 'Applications',
              data: filtered.map((i) => i.applications),
              backgroundColor: '#3B82F6',
              borderRadius: 4,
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
              labels: { boxWidth: 12, font: BASE_FONT, color: '#475569' },
            },
          },
          scales: {
            x: {
              beginAtZero: true,
              grid: { color: '#F1F5F9' },
              ticks: { font: BASE_FONT, color: '#64748B', precision: 0 },
            },
            y: {
              grid: { display: false },
              ticks: { font: BASE_FONT, color: '#475569' },
            },
          },
        }}
      />
    </div>
  );
}

export function StageDoughnutChart({ stageCounts }: { stageCounts: Record<string, number> }) {
  return (
    <div className="h-60 w-full flex items-center justify-center">
      <Doughnut
        data={{
          labels: Object.keys(stageCounts),
          datasets: [
            {
              data: Object.values(stageCounts),
              backgroundColor: ['#CBD5E1', '#64748B', '#3B82F6', '#1E3A8A', '#16A34A', '#DC2626'],
              borderWidth: 2,
              borderColor: '#FFFFFF',
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: {
            legend: {
              position: 'right',
              labels: { boxWidth: 10, font: BASE_FONT, color: '#334155', padding: 12 },
            },
          },
        }}
      />
    </div>
  );
}
