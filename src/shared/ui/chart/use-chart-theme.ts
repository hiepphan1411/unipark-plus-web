import { useEffect, useState } from 'react';
import { readChartTheme, type ChartTheme } from './chart-theme';

// Theo dõi thay đổi theme: store ghi CSS variable + data-theme/class lên <html>
export function useChartTheme(): ChartTheme {
  const [theme, setTheme] = useState(readChartTheme);
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(readChartTheme()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme'],
    });
    return () => observer.disconnect();
  }, []);
  return theme;
}
