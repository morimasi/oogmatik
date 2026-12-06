import { ValidationError } from '../utils/AppError.js';
import type { ContentBlock, OrchestratorResult, StudioGoalConfig } from '../types/activityStudio.js';
import { agentService } from './agentService.js';
import {
  generateMathExercises,
  generateMazePuzzle,
  generateSudokuPuzzle,
  generateWordSearchGrid,
  syllabifyTurkishText,
} from './activityStudio/puzzleEngines.js';

/** Atölye hattındaki altı aşamanın Türkçe uzman karşılıkları. */
const BDMIND_STAFF = {
  ideation: 'Prof. Dr. Selen Uçar — Nöro-Pedagojik Tasarım',
  content: 'Dr. Deniz Yılmaz — Kıdemli Özel Eğitim Yazarı',
  visual: 'Emre Tan — Bilişsel Ergonomi Mimarı',
  flow: 'Selin Arslan — AI Orkestrasyon Lideri',
  evaluation: 'Dr. Canan Kaya — Psikometri Uzmanı',
  integration: 'Bora Demir — Baş Sistem Mimarı',
} as const;

export async function generateActivityStudio(goal: StudioGoalConfig): Promise<OrchestratorResult> {
  if (!goal.topic || !goal.topic.trim()) {
    throw new ValidationError('Konu zorunludur.');
  }

  // Tüm Ordinaryüs ajan kadrosu Türkçe koordinasyonla etkinleştirilir;
  // atölye hattı bu kadronun ilgili uzmanlarını kullanır.
  const coordination = await agentService.coordinateAgents(
    `Etkinlik stüdyosu hedefi: ${goal.topic} (${goal.ageGroup}, ${goal.difficulty})`
  );
  const staff = BDMIND_STAFF;
  const messageOf = (agentId: string): string =>
    coordination.insights[agentId] ?? coordination.summary;
  const blocks = buildStudioBlocks(goal, messageOf('content'));

  return {
    success: true,
    agentOutputs: {
      ideation: {
        agentId: 'ideation',
        data: {
          topic: goal.topic,
          ageGroup: goal.ageGroup,
          profile: goal.profile,
          agent: staff.ideation,
          aktifAjanSayisi: coordination.activeAgentCount,
        },
        pedagogicalNote: messageOf('ideation'),
        tokenUsage: { input: 0, output: 0 },
        timestamp: new Date().toISOString()
      },
      content: {
        agentId: 'content',
        data: { blocks, agent: staff.content, aktifAjanSayisi: coordination.activeAgentCount },
        pedagogicalNote: messageOf('content'),
        tokenUsage: { input: 0, output: 0 },
        timestamp: new Date().toISOString()
      },
      visual: {
        agentId: 'visual',
        data: { agent: staff.visual, aktifAjanSayisi: coordination.activeAgentCount },
        pedagogicalNote: messageOf('visual'),
        tokenUsage: { input: 0, output: 0 },
        timestamp: new Date().toISOString()
      },
      flow: {
        agentId: 'flow',
        data: { agent: staff.flow, aktifAjanSayisi: coordination.activeAgentCount },
        pedagogicalNote: messageOf('flow'),
        tokenUsage: { input: 0, output: 0 },
        timestamp: new Date().toISOString()
      },
      evaluation: {
        agentId: 'evaluation',
        data: { agent: staff.evaluation, aktifAjanSayisi: coordination.activeAgentCount },
        pedagogicalNote: messageOf('evaluation'),
        tokenUsage: { input: 0, output: 0 },
        timestamp: new Date().toISOString()
      },
      integration: {
        agentId: 'integration',
        data: { agent: staff.integration, aktifAjanSayisi: coordination.activeAgentCount },
        pedagogicalNote: messageOf('integration'),
        tokenUsage: { input: 0, output: 0 },
        timestamp: new Date().toISOString()
      }
    },
    pipelineStatuses: {
      ideation: { agentId: 'ideation', status: 'completed' },
      content: { agentId: 'content', status: 'completed' },
      visual: { agentId: 'visual', status: 'completed' },
      flow: { agentId: 'flow', status: 'completed' },
      evaluation: { agentId: 'evaluation', status: 'completed' },
      integration: { agentId: 'integration', status: 'completed' }
    },
    totalTokens: { input: 0, output: 0 },
    cached: false,
    batchCount: 1,
    timestamp: new Date().toISOString()
  };
}

/**
 * Hedef yapılandırmasına göre A4 koordinatlı ve pedagojik notlu gerçek etkinlik blokları üretir.
 */
export function buildStudioBlocks(goal: StudioGoalConfig, pedagogicalNote: string): ContentBlock[] {
  const safeTopic = goal.topic.trim();
  const baseBlocks: ContentBlock[] = [
    {
      id: 'ues-title-1',
      type: 'title',
      content: `${safeTopic} — Kişiselleştirilmiş Çalışma Kâğıdı`,
      order: 0,
      x: 40,
      y: 36,
      width: 714,
      height: 56,
      zIndex: 1,
      pedagogicalNote,
    },
    {
      id: 'ues-explanation-1',
      type: 'explanation',
      content: `Hedef Beceriler: ${goal.targetSkills.join(', ') || safeTopic}. İlk adımdan başlayarak kendi hızında ilerleyebilirsin.`,
      order: 1,
      x: 40,
      y: 108,
      width: 714,
      height: 64,
      zIndex: 1,
      pedagogicalNote,
    },
  ];

  const activityKey = String(goal.activityType ?? '').toLowerCase();
  if (activityKey.includes('sudoku')) {
    const sudoku = generateSudokuPuzzle(goal.internalLevel);
    baseBlocks.push({
      id: 'ues-sudoku-1',
      type: 'activity',
      content: `Sudoku (${sudoku.difficultyLabel}) — Boş hücreler: ${sudoku.board.filter((v) => v === null).length}`,
      order: 2,
      x: 40,
      y: 192,
      width: 340,
      height: 340,
      zIndex: 1,
      pedagogicalNote,
      style: { sudoku },
    });
  } else if (activityKey.includes('maze') || activityKey.includes('labirent')) {
    const maze = generateMazePuzzle(8, 8);
    baseBlocks.push({
      id: 'ues-maze-1',
      type: 'activity',
      content: `Labirent Etkinliği (8x8) — Başlangıçtan bitişe giden yolu çiz.`,
      order: 2,
      x: 40,
      y: 192,
      width: 360,
      height: 360,
      zIndex: 1,
      pedagogicalNote,
      style: { maze },
    });
  } else if (activityKey.includes('math') || activityKey.includes('matematik')) {
    const mathExercises = generateMathExercises(goal.internalLevel, 6);
    baseBlocks.push({
      id: 'ues-math-1',
      type: 'activity',
      content: mathExercises.map((m, idx) => `${idx + 1}) ${m.expression} = ____`).join('   |   '),
      order: 2,
      x: 40,
      y: 192,
      width: 714,
      height: 220,
      zIndex: 1,
      pedagogicalNote,
      style: { mathExercises },
    });
  } else if (activityKey.includes('syllable') || activityKey.includes('hece')) {
    const syllables = syllabifyTurkishText(
      goal.targetSkills.length > 0 ? goal.targetSkills.join(' ') : safeTopic
    );
    baseBlocks.push({
      id: 'ues-syllable-1',
      type: 'activity',
      content: `Heceleme Çalışması: ${syllables.join(' | ')}`,
      order: 2,
      x: 40,
      y: 192,
      width: 714,
      height: 160,
      zIndex: 1,
      pedagogicalNote,
      style: { syllables },
    });
  } else {
    const seedWords = goal.targetSkills.length > 0 ? goal.targetSkills : [safeTopic, 'ODAK', 'OKUMA', 'ANLAMA'];
    const wordSearch = generateWordSearchGrid(seedWords, 10, false);
    baseBlocks.push({
      id: 'ues-wordsearch-1',
      type: 'activity',
      content: `Kelime Avı (${wordSearch.placedWords.join(', ')})`,
      order: 2,
      x: 40,
      y: 192,
      width: 420,
      height: 420,
      zIndex: 1,
      pedagogicalNote,
      style: { wordSearch },
    });
  }

  return baseBlocks;
}
