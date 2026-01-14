import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../../lib/utils';
import { Edit3, Info, ChevronDown, Check, ExternalLink } from 'lucide-react';

/**
 * ExpandingFieldCard
 * 
 * A premium, glassmorphism-first component that expands from a slim summary
 * to a full editable field with source metadata.
 * 
 * Features:
 * - Layout-transition (morphing) for smooth expansion.
 * - Bouncy spring physics.
 * - Earthy palette (Slate, Terracotta, Sage).
 * - Glassmorphism aesthetics.
 */
export const ExpandingFieldCard = ({
    label = "Field Label",
    value = "Generated response will appear here...",
    source = "Source Document.pdf",
    confidence = 0.95,
    onEdit
}) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const confidencePercent = Math.round(confidence * 100);
    const isLowConfidence = confidencePercent < 70;
    const isMediumConfidence = confidencePercent >= 70 && confidencePercent < 90;

    return (
        <motion.div
            layout
            transition={{
                type: "spring",
                stiffness: 300,
                damping: 30,
                mass: 0.8
            }}
            onClick={() => setIsExpanded(!isExpanded)}
            className={cn(
                "glass-card interactive-glass cursor-pointer group mb-4",
                isExpanded ? "p-6 border-terracotta-500/30" : "p-4",
                isLowConfidence && "border-yellow-500/30 bg-yellow-500/5",
                isMediumConfidence && "border-orange-500/20"
            )}
        >
            {/* Header / Summary View */}
            <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-3">
                    <motion.div
                        layout
                        className={cn(
                            "w-2 h-2 rounded-full",
                            confidencePercent > 90 ? "bg-sage-400 shadow-[0_0_8px_rgba(124,140,124,0.5)]" :
                            confidencePercent >= 70 ? "bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.5)]" :
                            "bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"
                        )}
                    />
                    <motion.span layout="position" className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                        {label}
                    </motion.span>
                    {isLowConfidence && (
                        <motion.span
                            layout="position"
                            className="text-yellow-400 text-xs"
                            title={`Low confidence: ${confidencePercent}%`}
                        >
                            ⚠️
                        </motion.span>
                    )}
                </div>

                <div className="flex items-center gap-4">
                    <AnimatePresence mode="wait">
                        {!isExpanded && (
                            <motion.span
                                key="summary-value"
                                initial={{ opacity: 0, x: 10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -10 }}
                                className="text-slate-300 font-medium truncate max-w-[200px] text-sm"
                            >
                                {value}
                            </motion.span>
                        )}
                    </AnimatePresence>
                    <motion.div
                        animate={{ rotate: isExpanded ? 180 : 0 }}
                        transition={{ type: "spring", stiffness: 200 }}
                        className="text-slate-500 group-hover:text-slate-300 transition-colors"
                    >
                        <ChevronDown size={18} />
                    </motion.div>
                </div>
            </div>

            {/* Expanded Content */}
            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 5 }}
                        transition={{ duration: 0.2, delay: 0.1 }}
                        className="mt-6 space-y-4 overflow-hidden"
                    >
                        {/* Low confidence warning */}
                        {isLowConfidence && (
                            <div className="mb-4 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                                <div className="flex items-center gap-2 text-yellow-400 text-xs font-semibold mb-1">
                                    <span>⚠️</span>
                                    <span>Low Confidence Prediction</span>
                                </div>
                                <div className="text-xs text-slate-400">
                                    This field has {confidencePercent}% confidence. Please review and verify the answer before submitting.
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-[10px] text-slate-500 font-bold uppercase tracking-widest flex items-center gap-2">
                                <Edit3 size={10} />
                                Refine Response
                                {isMediumConfidence && (
                                    <span className="text-orange-400 text-[9px] ml-auto">{confidencePercent}% confident</span>
                                )}
                            </label>
                            <div
                                className="relative group/edit"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <textarea
                                    className={cn(
                                        "w-full bg-slate-900/40 border rounded-2xl p-4 text-slate-100 focus:ring-2 outline-none transition-all resize-none min-h-[120px] text-sm leading-relaxed",
                                        isLowConfidence
                                            ? "border-yellow-500/30 focus:ring-yellow-500/30 focus:border-yellow-500/30"
                                            : "border-white/5 focus:ring-terracotta-500/30 focus:border-terracotta-500/30"
                                    )}
                                    defaultValue={value}
                                    placeholder="Type or edit response..."
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-white/5">
                            <div className="flex items-center gap-2.5 text-slate-400">
                                <div className={cn(
                                    "p-1.5 rounded-lg",
                                    isLowConfidence ? "bg-yellow-500/10" : "bg-white/5"
                                )}>
                                    <Info size={14} className={cn(
                                        isLowConfidence ? "text-yellow-400" : "text-sage-400"
                                    )} />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-tight flex items-center gap-2">
                                        Source Context
                                        <span className={cn(
                                            "text-[9px] font-normal",
                                            confidencePercent > 90 ? "text-sage-400" :
                                            confidencePercent >= 70 ? "text-orange-400" :
                                            "text-yellow-400"
                                        )}>
                                            {confidencePercent}% match
                                        </span>
                                    </span>
                                    <span className="text-xs text-slate-300 flex items-center gap-1 group/source cursor-pointer">
                                        {source}
                                        <ExternalLink size={10} className="group-hover/source:text-sage-400 transition-colors" />
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <button
                                    className="text-xs text-slate-400 hover:text-slate-200 transition-colors font-medium"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setIsExpanded(false);
                                    }}
                                >
                                    Cancel
                                </button>
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    className="btn-sage py-2 px-5 text-xs flex items-center gap-2"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setIsExpanded(false);
                                    }}
                                >
                                    <Check size={14} />
                                    Keep Response
                                </motion.button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};
