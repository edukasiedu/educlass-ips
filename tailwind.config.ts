import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#2563EB',
        secondary: '#38BDF8',
        accent: '#FACC15',
        success: '#22C55E',
        warning: '#F59E0B',
        background: '#F8FAFC',
        surface: '#FFFFFF',
        ink: '#1E293B',
      },
      fontFamily: {
        student: ['Nunito', 'sans-serif'],
        teacher: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
