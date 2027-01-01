import React from 'react';
import { X, Code, Cpu, Database, Cloud, Shield, Zap, ExternalLink, Layers, GitBranch, Terminal, Heart } from 'lucide-react';
import { motion } from 'framer-motion';

export const DeveloperVisionModule: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const techStack = [
    { category: 'Frontend', items: [
      { icon: Code, name: 'React 18 + TypeScript', desc: 'Katı mod, tip güvenliği' },
      { icon: Zap, name: 'Vite', desc: 'Hızlı build, HMR' },
      { icon: Layers, name: 'Tailwind + Framer Motion', desc: 'Glassmorphism UI, animasyonlar' },
      { icon: Heart, name: 'Lexend Font', desc: 'Dysleksi dostu tipografi' }
    ]},
    { category: 'AI & Backend', items: [
      { icon: Cpu, name: 'Gemini 1.5 Flash', desc: 'AI içerik üretimi, OCR' },
      { icon: Cloud, name: 'Vercel Serverless', desc: 'API endpointleri, edge functions' },
      { icon: Database, name: 'Firebase', desc: 'Auth, Firestore, Storage' },
      { icon: Shield, name: 'Zod Validation', desc: 'Tip güvenli doğrulama' }
    ]},
    { category: 'Güvenlik & Kalite', items: [
      { icon: GitBranch, name: 'Vitest', desc: 'Birim testi, kapsam' },
      { icon: Terminal, name: 'ESLint + Prettier', desc: 'Kod standardizasyonu' },
      { icon: ExternalLink, name: 'KVKK Uyumlu', desc: 'Veri güvenliği standartları' }
    ]}
  ];

  const principles = [
    'Her içerik gerçek bir çocuğa ulaşır — hata toleransı sıfır',
    'Disleksi dostu tasarım: Lexend yazı tipi, geniş satır aralığı',
    'KVKK uyumlu veri yönetimi — öğrenci gizliliği öncelikli',
    'MEB Özel Eğitim Yönetmeliği ve 573 KHK uyumlu içerik',
    'Tanı koyucu dil yasak — destek odaklı yaklaşım'
  ];

  const principlesDescriptions = [
    'Eğitim teknolojimiz, her çocuğun ihtiyaçlarına kesinlikle cevap verir',
    'Lexend font ve ergonomik tasarım, okuyucuyu yormaz',
    'Tüm öğrenci verileri KVKK gereğince şifrelenir ve güvenli tutulur',
    'Müdahaleler 573 KHK\'ye uygun olarak yürütülür',
    'Destek odaklı yaklaşım, her kullanıcıyı değerlendirir ve destekler'
  ];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-3">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="bg-[var(--bg-paper)] rounded-3xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden border border-[var(--border-color)] flex flex-col font-lexend"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--border-color)] bg-[var(--surface-glass)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[var(--accent-color)] rounded-xl flex items-center justify-center">
              <ExternalLink className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-black text-[var(--text-primary)] tracking-tight">Geliştirici Vizyonu</h2>
              <p className="text-[9px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Misyon & İlkeler</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-muted)] transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Tech Stack */}
          <div>
            <h3 className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-2">Teknoloji Stoğu</h3>
            <div className="grid grid-cols-2 gap-3">
              {techStack.map((section) => (
                <div key={section.category} className="bg-[var(--bg-secondary)] rounded-xl border border-[var(--border-color)] p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-black text-[var(--text-primary)] uppercase tracking-wider">{section.category}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[9px]">
                    {section.items.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <item.icon className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                        <span>{item.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Principles */}
          <div>
            <h3 className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-wider mb-2">Kurallar & İlkeler</h3>
            <div className="space-y-1.5">
              {principles.map((principle, i) => (
                <div key={i} className="p-3 bg-[var(--accent-muted)] rounded-xl border border-[var(--accent-color)]/20 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[var(--accent-color)]/10 flex items-center justify-center flex-shrink-0">
                    <Heart className="w-4 h-4 text-[var(--accent-color)]" />
                  </div>
                  <div>
                    <h4 className="text-[9px] font-black text-[var(--text-primary)]">{principle}</h4>
                    <p className="text-[9px] text-[var(--text-secondary)] mt-0.5 line-clamp-2">{principlesDescriptions[i]}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[var(--border-color)] bg-[var(--surface-glass)] flex items-center justify-between">
          <p className="text-[9px] text-[var(--text-muted)]">© 2026 bdmind. Tüm hakları saklı.</p>
          <button onClick={onClose} className="px-5 py-2 bg-[var(--accent-color)] text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all active:scale-95">
            Kapat
          </button>
        </div>
      </motion.div>
    </div>
  );
};