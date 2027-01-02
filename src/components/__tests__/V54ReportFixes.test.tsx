import { render, screen } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { PlayerProgress, Question, Stage } from '../../types/quiz';
import { buildHintLevels } from '../../utils/workedExample';
import { BattleSummary, type BattleResult } from '../BattleSummary';
import { DuoSpeedBuzzPanel } from '../duo/DuoPlayPanels';
import { DuoSetupPanel } from '../duo/DuoSetupPanel';
import { resolveHanziMistakeMessage } from '../HanziPractice';
import { ParentCenterModal } from '../ParentCenterModal';

const ROOT = path.resolve(__dirname, '../../..');

describe('V54 QA report fixes & anti-regression guards', () => {
  it('P2-1 & P2-2: g5 s2 social study notes are complete and g3 s2 hakka bullets are deduplicated', () => {
    const g5SocialNotes = JSON.parse(
      fs.readFileSync(
        path.join(ROOT, 'src/data/curriculum/study-notes/115-s2/g5/social.json'),
        'utf8',
      ),
    );
    const l2Bullets: string[] = g5SocialNotes.units[1].tldrBullets.map(
      (segs: Array<{ text: string }>) => segs.map((s) => s.text).join(''),
    );
    expect(l2Bullets.some((b) => /；七日猶豫期$/.test(b))).toBe(false);
    expect(l2Bullets.some((b) => /製造排廢減污$/.test(b))).toBe(false);
    const qBullet = l2Bullets.find((b) => b.includes('大秘密呢'));
    expect(qBullet?.endsWith('？')).toBe(true);

    const g3HakkaNotes = JSON.parse(
      fs.readFileSync(
        path.join(ROOT, 'src/data/curriculum/study-notes/115-s2/g3/hakka.json'),
        'utf8',
      ),
    );
    const u1Text = g3HakkaNotes.units[0].tldrBullets
      .map((segs: Array<{ text: string }>) => segs.map((s) => s.text).join(''))
      .join('\n');
    expect(u1Text.match(/行路.*走路/g)?.length ?? 0).toBeLessThanOrEqual(1);
  });

  it('P2-3 & P3-3: absurd distractors, anachronisms, and count mismatches are removed in g5 s2 social', () => {
    const packText = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s2/g5/social.json'),
      'utf8',
    );
    expect(packText).not.toContain('每人收十塊錢什麼事也不做');
    expect(packText).not.toContain('千年樹木全部砍下來賣光光');
    expect(packText).not.toContain('蒸汽核子動力巨型航空母艦');
    expect(packText).not.toContain('手機網路通訊軟體播報氣象');
    expect(packText).not.toContain('劉銘傳還創辦了哪兩項');
    expect(packText).not.toContain('透過「北茶南糖樟腦」銷往全世界');
  });

  it('P2-4: ParentCenterModal marks 家長學習週報 as PIN protected', () => {
    const dummyProgress = {
      nickname: '小探險家',
      xp: 100,
      coins: 50,
      selectedAvatarId: 'hero',
      unlockedAvatars: ['hero'],
      stageStars: {},
      wrongIds: [],
      totalAnswered: 0,
      totalCorrect: 0,
      streak: 0,
      bestStreak: 0,
      badges: [],
      parentPin: '1234',
    } as unknown as PlayerProgress;

    render(
      <ParentCenterModal
        open={true}
        progress={dummyProgress}
        profiles={[]}
        activeProfileId="default"
        onClose={vi.fn()}
        onOpenWeeklyReport={vi.fn()}
        onOpenTeacherPanel={vi.fn()}
        onOpenProfileSelector={vi.fn()}
        onOpenLegalModal={vi.fn()}
        onSwitchProfile={vi.fn()}
        onCreateProfile={vi.fn()}
        onDeleteProfile={vi.fn()}
        onExportBackup={vi.fn()}
        onImportProgress={vi.fn()}
        onMarkRewardUsed={vi.fn()}
        onRefundRewardVoucher={vi.fn()}
        onToggleFocusMode={vi.fn()}
        onToggleEyeCare={vi.fn()}
      />,
    );

    const reportBtn = screen.getByRole('button', { name: /家長學習週報/ });
    expect(reportBtn.textContent).toContain('需家長驗證解鎖');
  });

  it('P2-6 & P3-5: BattleSummary displays itemized coinBreakdown and returns to 錯題本 on wrong-review', () => {
    const stage: Stage = {
      id: 'wrong-review',
      subjectId: 'social',
      title: '錯題複習',
      description: '',
      difficulty: 'easy',
      monsterId: 'slime',
      monsterName: '記憶怪',
      monsterHp: 100,
      questions: [],
    };
    const result: BattleResult = {
      stageId: 'wrong-review',
      subjectId: 'social',
      stageTitle: '錯題複習',
      stars: 3,
      xpEarned: 50,
      coinsEarned: 80,
      correctCount: 5,
      totalCount: 5,
      wrongQuestions: [],
      solvedWrongIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
      isReviewMode: true,
      battleMode: 'wrong-review',
      attemptOutcomes: [],
      repairedCount: 0,
      coinBreakdown: [
        { label: '答題與通關獎勵', coins: 65 },
        { label: '錯題懸賞任務', coins: 15 },
      ],
    };

    render(
      <BattleSummary
        result={result}
        stage={stage}
        selectedAvatarId="hero"
        initialXp={0}
        maxCombo={5}
        focusMode={true}
        speechSlowMode={false}
        onRetry={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    const breakdown = screen.getByTestId('battle-summary-coin-breakdown');
    expect(breakdown.textContent).toContain('答題與通關獎勵 +65');
    expect(breakdown.textContent).toContain('錯題懸賞任務 +15');
    expect(breakdown.textContent).toContain('合計 +80');
    expect(screen.getByRole('button', { name: '返回錯題本' })).toBeTruthy();
  });

  it('P3-1: buildHintLevels avoids bare-number 23.5 Level 2 cue and non-math Level 3 spoilers', () => {
    const q: Question = {
      id: '115-s1-g5-social-u1-l1-q2',
      subjectId: 'social',
      prompt:
        '相對於世界同處「北緯 23.5 度北回歸線」上的許多乾燥大沙漠國家，臺灣卻顯得雨量充沛，這最主要受哪兩項因素影響？',
      options: [
        '代表臺灣並不受太陽熱度照射影響',
        '四面環海容易水氣蒸發補給，加上季節規律變換的季風',
        '因為臺灣位在高緯度地區',
        '因為中央山脈終年積雪融化',
      ],
      answerIndex: 1,
      explanation:
        '海洋水氣調節加上季風與山地地形，讓臺灣成為北回歸線上獨特的鬱鬱綠洲！',
      hint: '海島地形和季風怎麼幫臺灣留住水分擺脫乾燥沙漠命運？',
    };
    const [, level2, level3] = buildHintLevels(q);
    expect(level2).not.toContain('「23.5」');
    expect(level3).not.toContain('四面環海容易水氣蒸發補給');
    expect(level3).not.toContain('海洋水氣調節加上季風');
  });

  it('P3-2: Duo speed rules document combo +3 bonus and score label avoids 11 / 10', () => {
    render(
      <DuoSetupPanel
        duoMode="speed"
        subject="math"
        profiles={[]}
        nameA="哥哥"
        nameB="妹妹"
        gradeA={5}
        gradeB={3}
        nameErrorA={null}
        nameErrorB={null}
        flipTop={false}
        loading={false}
        onChangeMode={vi.fn()}
        onChangeSubject={vi.fn()}
        onChangeNameA={vi.fn()}
        onChangeNameB={vi.fn()}
        onChangeGradeA={vi.fn()}
        onChangeGradeB={vi.fn()}
        onChangeFlipTop={vi.fn()}
        onStart={vi.fn()}
      />,
    );
    expect(screen.getByText(/2 連擊以上 \+3 分/)).toBeTruthy();

    render(
      <DuoSpeedBuzzPanel
        who="A"
        playerName="哥哥"
        score={11}
        combo={3}
        question={undefined}
        speedState={{
          questionIndex: 4,
          timeLeft: 9,
          lockedA: false,
          lockedB: false,
          winnerThisRound: null,
          pickedOptIdx: null,
          lastMessage: null,
        }}
        flipTop={false}
        onBuzzAnswer={vi.fn()}
      />,
    );
    expect(screen.getByText('積分：11（先達 10 分勝）')).toBeTruthy();
  });

  it('v56 P1: App.tsx routes ALL weekly report entries through weeklyReportGateOpen PIN gate', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    const directCalls = appSrc.match(/setWeeklyReportOpen\(true\)/g) ?? [];
    expect(directCalls).toHaveLength(1);
    const gateCalls = appSrc.match(/setWeeklyReportGateOpen\(true\)/g) ?? [];
    expect(gateCalls.length).toBeGreaterThanOrEqual(3);
  });

  it('v56 P2: resolveHanziMistakeMessage matches 1-indexed hanzi-writer mistakesOnStroke', () => {
    // Trace mode threshold = 2: first miss must NOT mention blue hint; second miss DOES
    expect(resolveHanziMistakeMessage(1, 2)).not.toContain('藍色提示');
    expect(resolveHanziMistakeMessage(2, 2)).toContain('藍色提示');
    // Dictation mode threshold = 3
    expect(resolveHanziMistakeMessage(2, 3)).not.toContain('藍色提示');
    expect(resolveHanziMistakeMessage(3, 3)).toContain('藍色提示');
  });

  it('v56 P2: minnan u1-q2 explanation and speechText align with peh-suann Tâi-lô options', () => {
    const minnanPack = JSON.parse(
      fs.readFileSync(
        path.join(ROOT, 'src/data/curriculum/packs/115-s2/g3/minnan.json'),
        'utf8',
      ),
    );
    const q2 = minnanPack.stages[0].questions[1];
    expect(q2.explanation).toContain('peh-suann');
    expect(q2.explanation).not.toContain('peh 山');
    expect(q2.speechText).toContain('臺羅拼音');
  });

  it('v56 P2: workedExample Level 3 fallback rate stays reasonable on social & mandarin packs', () => {
    const g5s1Social = JSON.parse(
      fs.readFileSync(
        path.join(ROOT, 'src/data/curriculum/packs/115-s1/g5/social.json'),
        'utf8',
      ),
    );
    let total = 0;
    let generic = 0;
    for (const st of g5s1Social.stages) {
      for (const q of st.questions) {
        total += 1;
        const [, , level3] = buildHintLevels({ ...q, subjectId: 'social' });
        if (level3.includes('逐一檢查四個選項，排除年代')) generic += 1;
      }
    }
    expect(generic / total).toBeLessThan(0.4);
  });
});
