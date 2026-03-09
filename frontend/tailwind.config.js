/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        severity: {
          P1: '#dc2626',
          P2: '#ea580c',
          P3: '#ca8a04',
          P4: '#2563eb',
        },
        status: {
          Open: '#64748b',
          Investigating: '#0ea5e9',
          Mitigating: '#f59e0b',
          Resolved: '#22c55e',
          Closed: '#6b7280',
        },
      },
    },
  },
  plugins: [],
};
