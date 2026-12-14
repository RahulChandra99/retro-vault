import { Chart, BarController, BarElement, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend } from "chart.js";
Chart.register(BarController, BarElement, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend);

Chart.defaults.color = "#9a93b3";
Chart.defaults.borderColor = "#322d47";
Chart.defaults.font.family = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif";

export const COLORS = ["#f2c14e", "#7cc4ff", "#5fd39a", "#ff6b7a", "#c79bff", "#ff9f5a", "#9a93b3"];

// Returns a cleanup function so views can destroy charts on navigation.
export function chart(canvas, config) {
  const c = new Chart(canvas, {
    ...config,
    options: { responsive: true, maintainAspectRatio: false, animation: { duration: 300 }, ...config.options },
  });
  return () => c.destroy();
}
