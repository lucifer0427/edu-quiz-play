import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  findInteractiveExplainer,
  getAllInteractiveExplainers,
  resolveInteractiveExplainer,
} from '../../data/curriculum/papermorphManifest';
import { BUILTIN_STAGES } from '../../data/quizzes';
import type { LessonScript } from '../../types/lesson';
import type { Stage } from '../../types/quiz';
import { LessonPlayer } from '../LessonPlayer';
import { StageCard } from '../StageCard';

const G6_MATH_STAGE: Stage = {
  id: '115-s1-g6-math-u7',
  subjectId: 'math',
  title: '第七單元 圓面積與扇形面積',
  description: '圓面積公式推導與扇形面積計算',
  difficulty: 'medium',
  monsterId: 'mathCube',
  monsterName: '圓面積守衛',
  monsterHp: 80,
  questions: [],
};

const G5_RATIO_STAGE: Stage = {
  id: '115-s2-g5-math-u8',
  subjectId: 'math',
  title: '第8章 比率與百分率',
  description: '認識比率、百分率與生活折扣換算',
  difficulty: 'medium',
  monsterId: 'mathCube',
  monsterName: '百分率守衛',
  monsterHp: 80,
  questions: [],
};

const G6_MATH_LESSON: LessonScript = {
  schemaVersion: '2026.1',
  lessonId: 'lesson-115-s1-g6-math-u7',
  stageId: '115-s1-g6-math-u7',
  title: '第七單元 圓面積與扇形面積',
  ageBand: 'AGE_9_12_UPPER',
  subject: 'MATH',
  scenes: [
    {
      sceneId: 's1',
      componentType: 'ANCHOR_SCENE',
      title: '備援卡片第一幕',
      narrationText: '圓面積等於半徑乘以半徑乘以 3.14。',
      cognitiveChunks: ['半徑 × 半徑 × 3.14'],
      factGroundingSourceId: '115-s1/g6/math#u7',
    },
  ],
};

afterEach(() => {
  cleanup();
});

function dispatchFromIframe(
  iframe: HTMLIFrameElement,
  type: string,
  payload: Record<string, unknown> = {},
  origin = window.location.origin,
) {
  act(() => {
    window.dispatchEvent(
      new MessageEvent('message', {
        origin,
        source: iframe.contentWindow,
        data: { source: 'edu-explainer', type, payload },
      }),
    );
  });
}

describe('Papermorph pure-HTML explainer integration', () => {
  it('manifest registers all 6 interactive explainers across 4 subjects with metadata', () => {
    const all = getAllInteractiveExplainers();
    expect(all.length).toBeGreaterThanOrEqual(6);
    expect(findInteractiveExplainer('115-s1-g6-math-u7')?.slug).toBe(
      'g6-math-circle-area',
    );
    expect(findInteractiveExplainer('115-s1-g6-science-u2-l2')?.slug).toBe(
      'g6-science-heat-transfer',
    );
    expect(findInteractiveExplainer('115-s2-g5-math-u8')?.slug).toBe(
      'g5-math-ratio-percent',
    );
    expect(findInteractiveExplainer('115-s1-g6-science-u4-l2')?.slug).toBe(
      'g6-science-electromagnet',
    );
    expect(findInteractiveExplainer('115-s2-g5-social-u2-l2')?.slug).toBe(
      'g5-social-treaty-ports',
    );
    expect(findInteractiveExplainer('115-s1-g1-mandarin-u1-l4')?.defaultZhuyin).toBe(
      true,
    );
    for (const ch of all) {
      expect(ch.academicYear).toBe(115);
      expect([1, 2, 3, 4, 5, 6]).toContain(ch.grade);
      expect([1, 2]).toContain(ch.semester);
      expect(ch.subjectId).toBeTruthy();
    }
    expect(findInteractiveExplainer('non-existent-stage')).toBeNull();
  });

  it('resolves all 8 classic adventure stages to Tier 1 universal explainer while excluding custom/synthetic stages', () => {
    expect(BUILTIN_STAGES).toHaveLength(8);
    for (const st of BUILTIN_STAGES) {
      const resolved = resolveInteractiveExplainer(st, {
        ...G6_MATH_LESSON,
        lessonId: `lesson-${st.id}`,
        stageId: st.id,
        title: st.title,
      });
      expect(resolved?.tier).toBe('universal');
      expect(resolved?.slug).toBe('universal');
    }
    const customStage: Stage = {
      ...BUILTIN_STAGES[0],
      id: 'custom-stage-1',
      subjectId: 'custom',
    };
    expect(resolveInteractiveExplainer(customStage, G6_MATH_LESSON)).toBeNull();
    expect(
      resolveInteractiveExplainer(
        { ...BUILTIN_STAGES[0], id: 'test-stage-synthetic' },
        G6_MATH_LESSON,
      ),
    ).toBeNull();
  });

  it('defaultZhuyin lesson defaults Zhuyin ON without mutating global parent preference', () => {
    const onToggleParent = vi.fn();
    const g1Stage: Stage = {
      id: '115-s1-g1-mandarin-u1-l4',
      subjectId: 'mandarin',
      title: '第四課找一找、統整活動一',
      description: '象形字與部首探索',
      difficulty: 'easy',
      monsterId: 'mathCube',
      monsterName: '找字精靈',
      monsterHp: 50,
      questions: [],
    };
    render(
      <LessonPlayer
        lesson={{
          ...G6_MATH_LESSON,
          lessonId: 'lesson-115-s1-g1-mandarin-u1-l4',
          stageId: g1Stage.id,
          title: g1Stage.title,
          ageBand: 'AGE_6_8_LOWER',
          subject: 'LANGUAGE',
        }}
        stage={g1Stage}
        alreadyCompleted={false}
        showZhuyin={false}
        onToggleZhuyin={onToggleParent}
        onCompleteAndStartQuiz={vi.fn()}
        onCompleteAndExit={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    const zhBtn = screen.getByRole('button', { name: '注音：開' });
    expect(zhBtn).toBeInTheDocument();
    fireEvent.click(zhBtn);
    expect(screen.getByRole('button', { name: '注音：關' })).toBeInTheDocument();
    expect(onToggleParent).not.toHaveBeenCalled();
  });

  it('StageCard displays flagship badge for Tier 2 and interactive badge for Tier 1', () => {
    const { rerender } = render(
      <StageCard
        stage={G5_RATIO_STAGE}
        earnedStars={0}
        lesson={{ ...G6_MATH_LESSON, stageId: G5_RATIO_STAGE.id, lessonId: 'lesson-g5-ratio' }}
        gradeContextLabel="五年級下學期 · 數學"
        onStartStage={vi.fn()}
        onStartLesson={vi.fn()}
      />,
    );
    expect(screen.getByText('旗艦互動解說')).toBeInTheDocument();
    expect(screen.getByText('五年級下學期 · 數學')).toBeInTheDocument();

    const univStage: Stage = {
      ...G5_RATIO_STAGE,
      id: '115-s1-g4-math-u1',
      title: '一億以內的數',
    };
    rerender(
      <StageCard
        stage={univStage}
        earnedStars={0}
        lesson={{ ...G6_MATH_LESSON, stageId: univStage.id, lessonId: 'lesson-g4-u1' }}
        onStartStage={vi.fn()}
        onStartLesson={vi.fn()}
      />,
    );
    expect(screen.getByText('附互動解說')).toBeInTheDocument();
  });

  it('universal tier sends INIT_LESSON_PAYLOAD, handles REQUEST_OPEN_3D, and whitelists external links', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const stage3d: Stage = {
      id: '115-s1-g3-math-u5',
      subjectId: 'math',
      title: '第5章 角與形狀',
      description: '角與立體形狀觀察',
      difficulty: 'medium',
      monsterId: 'mathCube',
      monsterName: '角與形狀守衛',
      monsterHp: 80,
      questions: [],
    };
    const lesson3d: LessonScript = {
      ...G6_MATH_LESSON,
      lessonId: 'lesson-115-s1-g3-math-u5',
      stageId: stage3d.id,
      title: stage3d.title,
      scenes: [
        {
          sceneId: 's1',
          componentType: 'ANCHOR_SCENE',
          title: '第一幕',
          narrationText: '認識角度',
          cognitiveChunks: ['直角 90 度'],
          factGroundingSourceId: '115-s1/g3/math#u5',
        },
        {
          sceneId: 's2-3d',
          componentType: 'SPATIAL_3D_SCENE',
          title: '立體角度觀察',
          narrationText: '拖曳旋轉模型',
          cognitiveChunks: ['可自由旋轉'],
          spatial3dSpec: {
            modelType: 'ANGLE_SYMMETRY_3D',
            params: { angle: 90 },
            allowedControls: ['ORBIT_RESET'],
          },
          factGroundingSourceId: '115-s1/g3/math#u5',
        },
      ],
    };
    render(
      <LessonPlayer
        lesson={lesson3d}
        stage={stage3d}
        alreadyCompleted={false}
        onCompleteAndStartQuiz={vi.fn()}
        onCompleteAndExit={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    const iframe = screen.getByTitle(/第5章 角與形狀 互動解說/) as HTMLIFrameElement;
    expect(iframe.getAttribute('src')).toContain('papermorph/universal/');
    const postSpy = vi.spyOn(iframe.contentWindow!, 'postMessage');

    dispatchFromIframe(iframe, 'READY', { slug: 'universal', mode: 'universal' });
    expect(postSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        source: 'edu-quiz-play',
        type: 'INIT_LESSON_PAYLOAD',
        payload: expect.objectContaining({
          lessonPayload: expect.objectContaining({
            stageId: '115-s1-g3-math-u5',
            has3DScene: true,
          }),
        }),
      }),
      window.location.origin,
    );

    // 外部連結白名單攔截
    dispatchFromIframe(iframe, 'OPEN_EXTERNAL_LINK', { url: 'https://evil.example/phish' });
    expect(openSpy).not.toHaveBeenCalled();
    dispatchFromIframe(iframe, 'OPEN_EXTERNAL_LINK', { url: 'https://sutian.moe.edu.tw/' });
    expect(openSpy).toHaveBeenCalledWith(
      'https://sutian.moe.edu.tw/',
      '_blank',
      'noopener,noreferrer',
    );

    // 開啟 3D 立體模型 → 切換到卡片模式之立體觀察幕
    dispatchFromIframe(iframe, 'REQUEST_OPEN_3D', {});
    expect(screen.getByText('立體角度觀察')).toBeInTheDocument();
    openSpy.mockRestore();
  });

  it('mounts iframe by default for mapped stages and supports toggling to card view', () => {
    render(
      <LessonPlayer
        lesson={G6_MATH_LESSON}
        stage={G6_MATH_STAGE}
        alreadyCompleted={false}
        onCompleteAndStartQuiz={vi.fn()}
        onCompleteAndExit={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    const iframe = screen.getByTitle(/圓面積與扇形面積 互動解說/) as HTMLIFrameElement;
    expect(iframe).toBeInTheDocument();
    expect(iframe.getAttribute('src')).toContain(
      'papermorph/g6-math-circle-area/',
    );
    expect(iframe.getAttribute('sandbox')).toBe('allow-scripts allow-same-origin');

    // 手動切回簡潔卡片版
    fireEvent.click(screen.getByRole('button', { name: '切回簡潔卡片版' }));
    expect(screen.getByText('備援卡片第一幕')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '切回互動解說版' })).toBeInTheDocument();

    // 切回互動解說版
    fireEvent.click(screen.getByRole('button', { name: '切回互動解說版' }));
    expect(screen.getByTitle(/圓面積與扇形面積 互動解說/)).toBeInTheDocument();
  });

  it('enforces origin validation and bridges READY, REQUEST_ZHUYIN, and quiz callbacks', async () => {
    const onStartQuiz = vi.fn();
    const onSkip = vi.fn();
    render(
      <LessonPlayer
        lesson={G6_MATH_LESSON}
        stage={G6_MATH_STAGE}
        alreadyCompleted={false}
        showZhuyin
        onCompleteAndStartQuiz={onStartQuiz}
        onCompleteAndExit={vi.fn()}
        onSkipToQuizWithoutReward={onSkip}
        onExit={vi.fn()}
      />,
    );

    const iframe = screen.getByTitle(/圓面積與扇形面積 互動解說/) as HTMLIFrameElement;
    const postSpy = vi.spyOn(iframe.contentWindow!, 'postMessage');

    // 跨來源訊息必須被攔截忽略
    dispatchFromIframe(iframe, 'REQUEST_START_QUIZ', {}, 'https://evil.example');
    expect(onStartQuiz).not.toHaveBeenCalled();

    // 合法同源 READY → 送出 INIT_PREFS
    dispatchFromIframe(iframe, 'READY', { slug: 'g6-math-circle-area', totalBeats: 5 });
    expect(postSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        source: 'edu-quiz-play',
        type: 'INIT_PREFS',
        payload: expect.objectContaining({ showZhuyin: true, alreadyCompleted: false }),
      }),
      window.location.origin,
    );

    // 合法 REQUEST_ZHUYIN → 回傳包含注音的 ZHUYIN_DATA
    dispatchFromIframe(iframe, 'REQUEST_ZHUYIN', {
      requestId: 'zy-test-1',
      textsByKey: { 圓面積: '圓面積' },
    });
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          source: 'edu-quiz-play',
          type: 'ZHUYIN_DATA',
          payload: expect.objectContaining({
            requestId: 'zy-test-1',
            segmentsByKey: expect.objectContaining({
              圓面積: expect.arrayContaining([
                expect.objectContaining({ text: '圓', zhuyin: expect.any(String) }),
              ]),
            }),
          }),
        }),
        window.location.origin,
      );
    });

    // 過關與跳過回呼
    dispatchFromIframe(iframe, 'REQUEST_SKIP_TO_QUIZ', {});
    expect(onSkip).toHaveBeenCalledTimes(1);
    dispatchFromIframe(iframe, 'REQUEST_START_QUIZ', {});
    expect(onStartQuiz).toHaveBeenCalledTimes(1);
  });

  it('automatically falls back to card view on RUNTIME_ERROR message', () => {
    render(
      <LessonPlayer
        lesson={G6_MATH_LESSON}
        stage={G6_MATH_STAGE}
        alreadyCompleted={false}
        onCompleteAndStartQuiz={vi.fn()}
        onCompleteAndExit={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    const iframe = screen.getByTitle(/圓面積與扇形面積 互動解說/) as HTMLIFrameElement;
    dispatchFromIframe(iframe, 'RUNTIME_ERROR', { message: 'boom' });

    expect(screen.getByText(/互動解說發生暫時錯誤/)).toBeInTheDocument();
    expect(screen.getByText('備援卡片第一幕')).toBeInTheDocument();
  });
});
