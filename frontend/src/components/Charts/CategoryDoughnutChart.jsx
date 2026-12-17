import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const PALETTE = ['#0F2744', '#10B981', '#2563EB', '#F59E0B', '#0D9488', '#475569', '#64748B'];

export default function CategoryDoughnutChart({ data = [] }) {
  const chartData = {
    labels: data.map((d) => d.label),
    datasets: [
      {
        data: data.map((d) => d.value),
        backgroundColor: PALETTE.slice(0, data.length),
        borderWidth: 2,
        borderColor: '#FFFFFF',
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '64%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 10, padding: 12, font: { family: 'Inter', size: 11 } },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.label}: $${Number(ctx.raw).toLocaleString()}`,
        },
      },
    },
  };

  return (
    <div style={{ height: 280 }}>
      <Doughnut data={chartData} options={options} />
    </div>
  );
}
