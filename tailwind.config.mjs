/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                slate: {
                    900: '#0f172a',
                    800: '#1e293b',
                    700: '#334155',
                },
                terracotta: {
                    50: '#fdf4f2',
                    100: '#fbe9e5',
                    200: '#f7d2ca',
                    300: '#f0b1a3',
                    400: '#e58774',
                    500: '#d27c5c', // Main Terracotta
                    600: '#bc6349',
                    700: '#9d503b',
                    800: '#824334',
                    900: '#6c3b2f',
                },
                sage: {
                    50: '#f4f7f4',
                    100: '#e5ebe5',
                    200: '#ced9ce',
                    300: '#a8baab',
                    400: '#7c8c7c', // Main Sage
                    500: '#657465',
                    600: '#4f5b4f',
                    700: '#3f493f',
                    800: '#353c35',
                    900: '#2d332d',
                },
            },
            borderRadius: {
                '3xl': '24px',
                '4xl': '32px',
            },
            animation: {
                'shimmer': 'shimmer 2s linear infinite',
                'float': 'float 6s ease-in-out infinite',
            },
            keyframes: {
                shimmer: {
                    '0%': { backgroundPosition: '-200% 0' },
                    '100%': { backgroundPosition: '200% 0' },
                },
                float: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-10px)' },
                }
            },
            backdropBlur: {
                xs: '2px',
            }
        },
    },
    plugins: [],
}

