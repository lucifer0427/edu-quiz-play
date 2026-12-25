import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import zhuyinDict from '../../data/zhuyinDict.json';
import type { LocalProfileMeta, Stage } from '../../types/quiz';
import { buildSubjectDiagnostics } from '../../utils/learningDiagnostics';
import { DEFAULT_PROGRESS } from '../../utils/progressImport';
import { saveProgress } from '../../utils/storage';
import { FamilyEffortWall } from '../world-map/FamilyEffortWall';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('Audit Report Regression Fixes', () => {
  it('zhuyinDict fixes heteronyms, adds high-frequency phrases, and removes 長尾巴', () => {
    const phrases = zhuyinDict.phrases as Record<string, string>;
    expect(phrases['白天']).toBe('ㄅㄞˊ ㄊㄧㄢ');
    expect(phrases['公轉']).toBe('ㄍㄨㄥ ㄓㄨㄢˇ');
    expect(phrases['自轉']).toBe('ㄗˋ ㄓㄨㄢˇ');
    expect(phrases['空轉']).toBe('ㄎㄨㄥ ㄓㄨㄢˇ');
    expect(phrases['明朝']).toBe('ㄇㄧㄥˊ ㄔㄠˊ');
    expect(phrases['省事']).toBe('ㄕㄥˇ ㄕˋ');
    expect(phrases['盡量']).toBe('ㄐㄧㄣˇ ㄌㄧㄤˋ');
    expect(phrases['說服']).toBe('ㄕㄨㄛ ㄈㄨˊ');
    expect(phrases['說服力']).toBe('ㄕㄨㄛ ㄈㄨˊ ㄌㄧˋ');
    expect(phrases['學習']).toBe('ㄒㄩㄝˊ ㄒㄧˊ');
    expect(phrases['但是']).toBe('ㄉㄢˋ ㄕˋ');
    expect(phrases['長尾巴']).toBeUndefined();

    expect(phrases['減量']).toBe('ㄐㄧㄢˇ ㄌㄧㄤˋ');
    expect(phrases['總量']).toBe('ㄗㄨㄥˇ ㄌㄧㄤˋ');
    expect(phrases['雨量']).toBe('ㄩˇ ㄌㄧㄤˋ');
    expect(phrases['份量']).toBe('ㄈㄣˋ ㄌㄧㄤˋ');
    expect(phrases['用量']).toBe('ㄩㄥˋ ㄌㄧㄤˋ');
    expect(phrases['質量']).toBe('ㄓˊ ㄌㄧㄤˋ');
    expect(phrases['產量']).toBe('ㄔㄢˇ ㄌㄧㄤˋ');
    expect(phrases['海量']).toBe('ㄏㄞˇ ㄌㄧㄤˋ');
    expect(phrases['燃燒得']).toBe('ㄖㄢˊ ㄕㄠ ˙ㄉㄜ');
    expect(phrases['跑得']).toBe('ㄆㄠˇ ˙ㄉㄜ');
  });

  it('FamilyEffortWall reflects activeProgress dailyGoalQuestions immediately over stale localStorage', () => {
    const profiles: LocalProfileMeta[] = [
      { id: 'p1', nickname: '小明', selectedAvatarId: 'hero-1', createdAt: '2026-01-01' },
      { id: 'p2', nickname: '小華', selectedAvatarId: 'hero-2', createdAt: '2026-01-01' },
    ];
    saveProgress({ ...DEFAULT_PROGRESS, dailyGoalQuestions: 10 }, 'p1');
    saveProgress({ ...DEFAULT_PROGRESS, dailyGoalQuestions: 15 }, 'p2');

    render(
      <FamilyEffortWall
        profiles={profiles}
        activeProfileId="p1"
        activeProgress={{ ...DEFAULT_PROGRESS, dailyGoalQuestions: 5 }}
      />,
    );

    expect(screen.getByText('📝 今日 0/5 題')).toBeInTheDocument();
    expect(screen.getByText('📝 今日 0/15 題')).toBeInTheDocument();
  });

  it('buildSubjectDiagnostics maps internal passage tags to Chinese and excludes meta tags', () => {
    const stage: Stage = {
      id: 's1',
      title: '閱讀理解測試',
      description: '測試用關卡',
      difficulty: 'easy',
      monsterId: 'slime',
      monsterName: '史萊姆',
      monsterHp: 100,
      subjectId: 'mandarin',
      questions: [
        {
          id: 'q-read',
          prompt: '閱讀題',
          options: ['A', 'B', 'C', 'D'],
          answerIndex: 0,
          explanation: '解析',
          tags: ['reading-passage', 'g3', 'mandarin'],
        },
        {
          id: 'q-exp',
          prompt: '實驗題',
          options: ['A', 'B', 'C', 'D'],
          answerIndex: 1,
          explanation: '解析',
          tags: ['experiment-passage', 'listening', 'g5', 'science'],
        },
      ],
    };

    const report = buildSubjectDiagnostics([stage], undefined, {}, ['q-read']);
    const tags = report.tagSummaries.map((t) => t.tag);
    expect(tags).toContain('閱讀理解');
    expect(tags).toContain('實驗探究');
    expect(tags).toContain('聽力理解');
    expect(tags).not.toContain('reading-passage');
    expect(tags).not.toContain('experiment-passage');
    expect(tags).not.toContain('listening');
    expect(tags).not.toContain('g3');
    expect(tags).not.toContain('g5');
    expect(tags).not.toContain('mandarin');
    expect(tags).not.toContain('science');
  });
});
