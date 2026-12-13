import type { Estate } from './engine/types';

export const formatAmount = (value: number, unit: Estate['unit']) => {
  const text = (Math.round(value * 100) / 100).toLocaleString('he-IL', { maximumFractionDigits: 2 });
  return unit === 'ils' ? `${text} ₪` : `${text} פרוסות`;
};
