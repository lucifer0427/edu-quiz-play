import { render } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Question } from '../../types/quiz';
import { buildHintLevels } from '../../utils/workedExample';
import { generateG6S1U2FractionDiv } from '../../utils/generators/g6Math';
import { RareGlyphText } from '../RubyText';

const ROOT = path.resolve(__dirname, '../../..');

describe('V62 QA report fixes & anti-regression guards', () => {
  it('P2-1: g6 s1 social fixes 自由權力 typo and truncated bullets', () => {
    const lesson = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/lessons/115-s1/g6/social.json'),
      'utf8',
    );
    expect(lesson).not.toContain('集會自由權力');
    expect(lesson).toContain('集會自由權利。');
    expect(lesson).not.toContain('面對快速變遷世界"');
    expect(lesson).not.toContain('與人溫暖溝通協作共"');
    expect(lesson).not.toContain('真正獨；');
    expect(lesson).not.toContain('泥沙塞滿淹；');
    expect(lesson).not.toContain('而非整個人生全部真"');

    const studyNotes = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/study-notes/115-s1/g6/social.json'),
      'utf8',
    );
    expect(studyNotes).not.toContain('集會自由權力');
    expect(studyNotes).not.toContain('核心觀念與應用：');
  });

  it('P2-3: g5 s2 social removes boilerplate prefixes and broken quotes; g5 s2 hakka removes unit duplicates', () => {
    const g5SocialNotes = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/study-notes/115-s2/g5/social.json'),
      'utf8',
    );
    expect(g5SocialNotes).not.toContain('茶葉」與「樟腦');
    expect(g5SocialNotes).not.toContain('鄧雨賢／創"');
    expect(g5SocialNotes).not.toContain('核心觀念與應用：');
    expect(g5SocialNotes).not.toContain('觀察重點，連結前幕原理加深理解');

    const g5HakkaNotes = JSON.parse(
      fs.readFileSync(
        path.join(ROOT, 'src/data/curriculum/study-notes/115-s2/g5/hakka.json'),
        'utf8',
      ),
    );
    const u2 = g5HakkaNotes.units.find((u: { unitId: string }) => u.unitId === '115-s2-g5-hakka-u2');
    const u2Bullets: string[] = u2.tldrBullets.map((segs: Array<{ text: string }>) =>
      segs.map((s) => s.text).join('').trim(),
    );
    expect(u2Bullets.length).toBeGreaterThanOrEqual(4);
    expect(u2Bullets.some((b) => b.includes('承蒙你'))).toBe(true);
    expect(u2Bullets.filter((b) => b.includes('當煞猛')).length).toBeLessThanOrEqual(1);
  });

  it('P2-4: reported half-sentence and absurd distractors are replaced cleanly', () => {
    const minnan = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s2/g5/minnan.json'),
      'utf8',
    );
    expect(minnan).not.toContain('每年農曆三月全臺各地信眾熱情參');
    expect(minnan).not.toContain('媽祖在三月會搬家到外國去');

    const hakka = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s2/g5/hakka.json'),
      'utf8',
    );
    expect(hakka).not.toContain('傘」字含多人"');
    expect(hakka).not.toContain('防禦野獸的武器');

    const mandarin = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s1/g2/mandarin.json'),
      'utf8',
    );
    expect(mandarin).not.toContain('"把鞋子沾染"');

    const life = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s1/g2/life.json'),
      'utf8',
    );
    expect(life).not.toContain('滾燙開水壺直接全部淋在小貓咪身上');

    const socialG5 = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s1/g5/social.json'),
      'utf8',
    );
    expect(socialG5).not.toContain('全年都受極地氣團影響');
  });

  it('P2-5: RareGlyphText renders 𪹚 fallback while preserving exact Unicode textContent', () => {
    const { container } = render(<RareGlyphText text="苗栗𪹚龍活動" />);
    expect(container.textContent).toBe('苗栗𪹚龍活動');
    expect(container.querySelector('.rare-glyph-bong')).not.toBeNull();
  });

  it('P2-5: Hakka unit 1 cards clarify Sixian unmarked去聲/陽入 and iuˇ/iuˊ distinction', () => {
    const hakkaLesson = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/lessons/115-s2/g5/hakka.json'),
      'utf8',
    );
    expect(hakkaLesson).toContain('去聲 55、陽入 5 無調號');
    expect(hakkaLesson).toContain('iuˇ＝油／iuˊ＝有');
    expect(hakkaLesson).not.toContain('盡熱心（四縣腔）');
    expect(hakkaLesson).not.toContain('洗三朝（四縣腔）');
  });

  it('P3: buildHintLevels masks exact answers and suppresses near-paraphrase level1 hints', () => {
    const exactQ: Question = {
      id: 'test-hint-exact',
      prompt: '臺灣梅雨季節主要發生在什麼月份？',
      options: ['五月至六月', '一月至二月', '九月至十月', '十一月至十二月'],
      answerIndex: 0,
      explanation: '梅雨季節主要出現在五月至六月。',
      hint: '臺灣梅雨季節通常是五月至六月鋒面滯留時期',
      subjectId: 'social',
    };
    const [exactLevel1] = buildHintLevels(exactQ);
    expect(exactLevel1).not.toContain('五月至六月');
    expect(exactLevel1).toContain('（？）');

    const paraQ: Question = {
      id: 'test-hint-paraphrase',
      prompt: '為什麼臺灣雨量充沛？',
      options: ['四面環海容易補給水氣且受季風影響', '位在乾燥副熱帶高壓帶中心', '全年盛行下沉氣流與焚風', '只有冬季才會產生地形降雨'],
      answerIndex: 0,
      explanation: '臺灣四面環海加上季風吹拂，水氣充足。',
      hint: '提示重點在四面環海容易補給水氣的地理條件',
      subjectId: 'social',
    };
    const [paraLevel1] = buildHintLevels(paraQ);
    expect(paraLevel1).toContain('🔍 關鍵線索');
  });

  it('P3: g6s1-u2 fraction division generator diversifies word-problem contexts across a round', () => {
    const questions = generateG6S1U2FractionDiv(18);
    const ribbonCount = questions.filter((q) => q.prompt.includes('彩帶')).length;
    expect(ribbonCount).toBeLessThan(3);
    for (const q of questions) {
      expect(q.prompt).not.toContain('成成');
      expect(q.prompt).not.toMatch(/一條長\s*\d+\s*公升/);
    }
  });

  it('P2-6: PwaUpdateBanner responds to manual check event without suppressing reload alerts', async () => {
    const { PwaUpdateBanner, CHECK_UPDATE_EVENT } = await import('../PwaUpdateBanner');
    const { act, screen } = await import('@testing-library/react');
    render(<PwaUpdateBanner />);
    act(() => {
      window.dispatchEvent(new CustomEvent(CHECK_UPDATE_EVENT));
    });
    const status = await screen.findByRole('status');
    expect(status.textContent).toMatch(/開發預覽環境|最新版本/);
  });

  it('P3: DailyMissionCard renders clear over-goal text when answeredToday > goal', async () => {
    const { DailyMissionCard } = await import('../DailyMissionCard');
    const { screen } = await import('@testing-library/react');
    render(
      <DailyMissionCard
        todayStats={{
          answeredToday: 133,
          lessonsToday: 1,
          goal: 5,
          goalPercent: 100,
          goalReached: true,
          streakDays: 2,
        }}
        activeGradeLabel="五年級"
        activeSemester={1}
        subjectShortName="國語"
        dueWrongCount={0}
        totalWrongCount={0}
        recommendedNext={null}
        onStartStage={() => {}}
        onGoWrongBook={() => {}}
      />,
    );
    expect(screen.getByText(/今日已練習 133 題（已超過目標 5 題）/)).toBeTruthy();
  });

  it('P3: DuoFinishedCard displays legacy score footnote when bestScore exceeds SPEED_TARGET_SCORE', async () => {
    const { DuoFinishedCard } = await import('../duo/DuoPlayPanels');
    const { screen } = await import('@testing-library/react');
    render(
      <DuoFinishedCard
        duoMode="speed"
        nameA="甲"
        nameB="乙"
        gradeA={5}
        gradeB={5}
        scoreA={10}
        scoreB={6}
        leaderboard={[{ name: '甲', wins: 3, bestScore: 11 }]}
        onReplay={() => {}}
        onBackToLobby={() => {}}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText(/舊版賽制歷史成績/)).toBeTruthy();
  });

  it('P3: LessonPlayer shows first-attempt warmup score badge (1 / 2) after retry', async () => {
    const { LessonPlayer } = await import('../LessonPlayer');
    const { fireEvent, screen } = await import('@testing-library/react');
    render(
      <LessonPlayer
        stage={{
          id: 'test-warmup-stage',
          title: '測試暖身關',
          description: '測試暖身說明',
          subjectId: 'minnan',
          monsterId: 'slime',
          monsterName: '魔王',
          monsterHp: 100,
          difficulty: 'easy',
          questions: [],
        }}
        lesson={{
          schemaVersion: '2026.1',
          lessonId: 'test-warmup-lesson',
          stageId: 'test-warmup-stage',
          title: '測試暖身課',
          ageBand: 'AGE_9_12_UPPER',
          subject: 'LANGUAGE',
          scenes: [
            {
              sceneId: 's1',
              componentType: 'WARMUP_CHECK',
              title: '暖身小試',
              narrationText: '暖身說明',
              cognitiveChunks: ['重點一'],
              factGroundingSourceId: 'test',
              warmupChecks: [
                {
                  prompt: '第一題正解是甲？',
                  options: ['甲正解', '乙錯', '丙錯', '丁錯'],
                  answerIndex: 0,
                  feedbackCorrect: '答對1',
                  feedbackRetry: '再試1',
                },
                {
                  prompt: '第二題正解是乙？',
                  options: ['甲錯', '乙正解', '丙錯', '丁錯'],
                  answerIndex: 1,
                  feedbackCorrect: '答對2',
                  feedbackRetry: '再試2',
                },
              ],
            },
          ],
        }}
        alreadyCompleted={false}
        showZhuyin={false}
        autoReadQuestion={false}
        speechSlowMode={false}
        onCompleteAndStartQuiz={() => {}}
        onCompleteAndExit={() => {}}
        onExit={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /甲正解/ }));
    fireEvent.click(screen.getByRole('button', { name: /下一題暖身/ }));
    fireEvent.click(screen.getByRole('button', { name: /甲錯/ }));
    fireEvent.click(screen.getByRole('button', { name: /乙正解/ }));
    expect(screen.getByTestId('warmup-first-score').textContent).toContain('首次答對 1 / 2 題');
  });
});
