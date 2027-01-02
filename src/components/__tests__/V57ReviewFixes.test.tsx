import { fireEvent, render, screen } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { SUBJECT_META } from '../../data/subjects';
import type { PlayerProgress, Question, Stage } from '../../types/quiz';
import { synthesizeLessonForStage } from '../../utils/lessonSynthesizer';
import { createDefaultProgress } from '../../utils/storage';
import { buildWorkedExampleFromQuestion } from '../../utils/workedExample';
import { AdventureLobby } from '../adventure/AdventureLobby';
import { ToolkitHub } from '../ToolkitHub';
import { CurriculumStageList } from '../world-map/CurriculumStageList';

const ROOT = path.resolve(__dirname, '../../..');

describe('V57 QA report fixes & anti-regression guards (v58)', () => {
  it('ISS-01: buildWorkedExampleFromQuestion uses subject-appropriate fallback steps and contrast for non-math subjects', () => {
    const mandarinQ: Question = {
      id: 'test-mandarin-01',
      subjectId: 'mandarin',
      prompt: '「挑」ㄊㄧㄠ 最適合搭配下列哪一組語詞？',
      options: ['挑選、挑剔', '挑戰、挑燈', '挑水、挑夫', '挑撥、挑釁'],
      answerIndex: 0,
      explanation: '「挑」讀 ㄊㄧㄠ 表示選擇與挑剔',
    };

    const we = buildWorkedExampleFromQuestion(mandarinQ, 3);
    const joined = [...we.steps, we.commonErrorContrast].join('\n');
    expect(joined).not.toMatch(/已知數字|最終要問的單位|算出的結果|確認單位與選項|加減法|乘除/);
    expect(joined).toMatch(/字詞|讀音|語境|同音字|破音字/);

    const scienceQ: Question = {
      id: 'test-science-01',
      subjectId: 'science',
      prompt: '下列哪一項是磁鐵吸引力的特性？',
      options: ['異極相吸', '同極相吸', '只能吸塑膠', '無法隔紙吸引'],
      answerIndex: 0,
      explanation: '磁鐵不同磁極會互相吸引',
    };
    const sciWe = buildWorkedExampleFromQuestion(scienceQ, 4);
    expect([...sciWe.steps, sciWe.commonErrorContrast].join('\n')).not.toMatch(/已知數字|最終要問的單位/);
    expect(sciWe.commonErrorContrast).toContain('控制變因');

    const unknownSubjectQ: Question = {
      id: 'test-unknown-01',
      prompt: '某個概念的基本含義為何？',
      options: ['甲', '乙', '丙', '丁'],
      answerIndex: 0,
      explanation: '甲代表正確含義',
    };
    const unknownWe = buildWorkedExampleFromQuestion(unknownSubjectQ, 4);
    expect([...unknownWe.steps, unknownWe.commonErrorContrast].join('\n')).not.toMatch(
      /已知數字|最終要問的單位|算出的結果|確認單位與選項/,
    );
  });

  it('ISS-02 & ISS-06: synthesized lessons do not reference missing diagrams, avoid verbatim error duplication, and preserve science/social contrast', () => {
    const stage: Stage = {
      id: '115-s1-g3-mandarin-u1-l1',
      subjectId: 'mandarin',
      title: '字音字形大挑戰',
      description: '認識常見多音字與容易寫錯的部首字。',
      difficulty: 'easy',
      monsterId: 'slime',
      monsterName: '錯字怪',
      monsterHp: 100,
      curriculum: { academicYear: 115, semester: 1, grade: 3, unitNo: 1 },
      questions: [
        {
          id: 'q-syn-01',
          prompt: '「縫」ㄈㄥˊ 最適合搭配下列哪一組語詞？',
          options: ['縫補、裁縫', '裂縫、石縫', '門縫、夾縫', '隙縫、牆縫'],
          answerIndex: 0,
          explanation: '「縫」讀 ㄈㄥˊ 表示用針線縫合',
        } as Question,
      ],
    };

    const lesson = synthesizeLessonForStage(stage);
    const s1 = lesson.scenes[0];
    if (!s1.visualSpec) {
      expect(s1.narrationText).not.toMatch(/上方圖解|搭配圖解|如下圖|看圖解/);
      expect(s1.analogyAnchor ?? '').not.toMatch(/上方圖解|搭配圖解|如下圖|看圖解/);
    }
    const s2 = lesson.scenes[1];
    expect((s2.workedExampleData?.steps ?? []).join('\n')).not.toMatch(
      /已知數字|最終要問的單位|算出的結果|確認單位與選項/,
    );
    expect(s2.cognitiveChunks[0]).toContain('關鍵詞');
    expect(s2.cognitiveChunks[1]).toContain('紅框');
    expect(s2.cognitiveChunks[1]).not.toBe(
      `常見陷阱提醒：${s2.workedExampleData?.commonErrorContrast.replace(/^常見錯誤[：:]\s*/, '')}`,
    );

    const sciLesson = synthesizeLessonForStage({
      ...stage,
      id: '115-s1-g4-science-u1-l1',
      subjectId: 'science',
      title: '磁鐵與力量',
    });
    expect(sciLesson.scenes[1].workedExampleData?.commonErrorContrast).toContain('控制變因');
  });

  it('ISS-03: vertical zhuyin CSS rules maintain legible spacing without max-height clipping', () => {
    for (const rel of ['src/index.css', 'public/papermorph/lib/theme-tw.css']) {
      const css = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(css, rel).toContain('line-height: 2.3;');
      expect(css, rel).toContain('font-size: 0.48em;');
      expect(css, rel).toContain('max-height: none;');
      expect(css, rel).toContain('letter-spacing: 0;');
      expect(css, rel).not.toContain('max-height: 2.4em;');
    }
  });

  it('ISS-04: AdventureLobby collapses secondary exploration panels by default in focusMode and updates header label', () => {
    const baseProgress: PlayerProgress = {
      ...createDefaultProgress(),
      focusMode: true,
    };

    render(
      <AdventureLobby
        progress={baseProgress}
        profiles={[]}
        activeGrade={3}
        dueWrongCount={0}
        onContinueAdventure={vi.fn()}
        onOpenCodex={vi.fn()}
        onOpenWrongBook={vi.fn()}
        onOpenEncyclopedia={vi.fn()}
      />,
    );

    expect(screen.getByText('探索活動（家庭營地）')).toBeTruthy();
    expect(screen.queryByText(/每日冷知識/)).toBeNull();
    const toggle = screen.getByRole('button', { name: /展開探索活動/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById('adventure-explore-panel')).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById('adventure-explore-panel')).not.toBeNull();
    expect(screen.getByRole('button', { name: /收合探索活動/ })).toBeTruthy();
  });

  it('ISS-05: CurriculumStageList renders skeleton while packLoading is true even when a previous loadedPack exists', () => {
    const staleStage: Stage = {
      id: 'stale-stage-1',
      subjectId: 'math',
      title: '舊學期殘留關卡',
      description: '不應在切換載入中出現',
      difficulty: 'easy',
      monsterId: 'slime',
      monsterName: '史萊姆',
      monsterHp: 100,
      questions: [],
    };
    const mathMeta = SUBJECT_META.math;

    render(
      <CurriculumStageList
        activeGrade={4}
        activeSemester={1}
        activeCurriculumSubject="math"
        curriculumMeta={mathMeta}
        catalogLoading={false}
        packLoading={true}
        loadedPack={{
          packId: '115-s1-g3-math',
          academicYear: 115,
          semester: 1,
          grade: 3,
          subjectId: 'math',
          stages: [staleStage],
        }}
        loadedLessonPack={null}
        stagesByUnit={{ map: new Map(), unmapped: [staleStage] }}
        packSpellingWords={[]}
        progress={createDefaultProgress()}
        onOpenPackSpelling={vi.fn()}
        onPracticeStageSpelling={vi.fn()}
        onStartStage={vi.fn()}
      />,
    );

    expect(screen.getByRole('status', { name: '載入課綱與關卡中' })).toBeTruthy();
    expect(screen.queryByText('舊學期殘留關卡')).toBeNull();
  });

  it('ISS-07: ToolkitHub displays grade-appropriate badge and accurate math tool list', () => {
    render(
      <ToolkitHub
        coins={120}
        activeGrade={5}
        onOpenHanzi={vi.fn()}
        onOpenMathTools={vi.fn()}
        onOpenDuoMode={vi.fn()}
        onOpenShop={vi.fn()}
      />,
    );

    expect(screen.getByText('推薦給 5 年級')).toBeTruthy();
    expect(screen.getByText(/分數視覺條、面積切割板與速率數線/)).toBeTruthy();
  });

  it('Section 7 CI guardrail: validateLessonPack rejects non-math math-template leaks and missing-visual references', async () => {
    const modPath = path.join(ROOT, 'scripts/validate-lessons.mjs');
    const mod = (await import(/* @vite-ignore */ modPath)) as {
      validateLessonPack: (
        pack: Record<string, unknown>,
        relPath: string,
        validStageIds: Set<string>,
        sourceUnitIndex: Map<string, Set<number>>,
      ) => string[];
    };

    const badPack = {
      schemaVersion: '2026.1',
      packId: '115-s1-g3-mandarin',
      academicYear: 115,
      semester: 1,
      grade: 3,
      subjectId: 'mandarin',
      lessons: [
        {
          schemaVersion: '2026.1',
          lessonId: 'neg-test-lesson',
          stageId: 'neg-stage-1',
          title: '測試負面案例',
          ageBand: 'AGE_9_12_UPPER',
          subject: 'LANGUAGE',
          scenes: [
            {
              sceneId: 's1',
              componentType: 'ANCHOR_SCENE',
              title: '缺少圖解卻提及圖解',
              narrationText: '請透過上方圖解觀察生字結構。',
              cognitiveChunks: ['先圈出題目中的已知數字'],
              factGroundingSourceId: '115-s1/g3/mandarin#u1',
            },
          ],
        },
      ],
    };

    const errs = mod.validateLessonPack(
      badPack,
      'src/data/curriculum/lessons/115-s1/g3/mandarin.json',
      new Set(['neg-stage-1']),
      new Map([['115-s1/g3/mandarin', new Set([1])]]),
    );

    expect(errs.some((e) => e.includes('非數學科微課程不可混用數學模板用語'))).toBe(true);
    expect(errs.some((e) => e.includes('缺少 visualSpec'))).toBe(true);
  });
});
