import React from 'react';
import { ExpandingFieldCard } from './components/ui/ExpandingFieldCard';
import './design-system/index.css';

const App = () => {
    return (
        <div className="min-h-screen p-8 max-w-lg mx-auto bg-slate-900">
            <header className="mb-10 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-100 tracking-tight">Prism AI</h1>
                    <p className="text-sm text-slate-500 font-medium">Form Intelligence • Earthy Edition</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-terracotta-500 flex items-center justify-center animate-float shadow-2xl shadow-terracotta-500/20">
                    <div className="w-4 h-4 rounded-full bg-white/30 backdrop-blur-sm" />
                </div>
            </header>

            <div className="space-y-6">
                <section>
                    <h2 className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] mb-4 ml-1">Detected Fields</h2>

                    <ExpandingFieldCard
                        label="Full Name"
                        value="Atul Rokkam"
                        source="resume_2024.pdf"
                        confidence={0.98}
                    />

                    <ExpandingFieldCard
                        label="Experience Summary"
                        value="Software engineer with 5+ years of experience in AI automation and product development. Previously at Zenith and Acme Inc."
                        source="linkedin_profile_export.csv"
                        confidence={0.88}
                    />

                    <ExpandingFieldCard
                        label="Preferred Location"
                        value="Remote (Global)"
                        source="user_preferences.json"
                        confidence={0.95}
                    />
                </section>

                <section className="pt-6">
                    <button className="w-full btn-terracotta flex items-center justify-center gap-2">
                        Fill All Fields
                        <span className="text-[10px] opacity-70 px-1.5 py-0.5 rounded-md border border-white/20">⌘F</span>
                    </button>
                </section>
            </div>

            <footer className="mt-12 text-center">
                <p className="text-[10px] text-slate-600 font-bold uppercase tracking-widest">
                    Powered by Gemini 1.5 Pro
                </p>
            </footer>
        </div>
    );
};

export default App;
