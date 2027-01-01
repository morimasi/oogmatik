import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface StudentPremiumCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  icon?: string;
  gradient?: string;
  delay?: number;
}

export function StudentPremiumCard({ title, subtitle, children, icon = 'fa-star', gradient = 'from-indigo-500/10 to-purple-500/10', delay = 0 }: StudentPremiumCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: 'easeOut' }}
      whileHover={{ scale: 1.02, y: -2 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className={`relative overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] shadow-lg transition-all duration-300 hover:shadow-xl hover:border-[var(--accent-color)]/30 bg-gradient-to-br ${gradient}`}
    >
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none"
          />
        )}
      </AnimatePresence>

      <div className="relative p-5">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 bg-[var(--accent-muted)] text-[var(--accent-color)] rounded-xl flex items-center justify-center">
            <i className={`fa-solid ${icon} text-lg`}></i>
          </div>
          <div>
            <h3 className="text-[13px] font-black text-[var(--text-primary)] uppercase tracking-tight">{title}</h3>
            {subtitle && <p className="text-[11px] text-[var(--text-muted)]">{subtitle}</p>}
          </div>
        </div>
        <div className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
          {children}
        </div>
      </div>
    </motion.div>
  );
}

export default StudentPremiumCard;
