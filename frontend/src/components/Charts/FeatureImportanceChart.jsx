import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

export default function FeatureImportanceChart({ data = [] }) {
  const chartData = {
    labels: data.map((d) => d.feature),
    datasets: [
      {
        label: 'Model Weight (%)',
        data: data.map((d) => d.importance),
        backgroundColor: data.map((_, idx) => (idx < 2 ? '#0F2744' : '#10B981')),
        borderRadius: 5,
        barThickness: 16,
      },
    ],
  };

  const options = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => `Importance: ${ctx.raw}%`,
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        grid: { color: '#F1F5F9' },
        ticks: { callback: (val) => `${val}%` },
      },
      y: { grid: { display: false } },
    },
  };

  return (
    <div style={{ height: 260 }}>
      <Bar data={chartData} options={options} />
    </div>
  );
}
