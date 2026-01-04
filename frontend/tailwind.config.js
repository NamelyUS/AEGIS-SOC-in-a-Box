/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                mono: ['"JetBrains Mono"', 'monospace'], // Ensure you assume a mono font is available or linked
            },
            colors: {
                background: '#0a0a0c',
                surface: '#12141c',
                primary: '#00ffb2',    // Neon Cyan
                secondary: '#6366f1',  // Indigo
                accent: '#f43f5e',     // Rose
                danger: '#cf222e',
                success: '#2da44e',
                warning: '#d29922',
            },
            animation: {
                'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            }
        },
    },
    plugins: [],
}
