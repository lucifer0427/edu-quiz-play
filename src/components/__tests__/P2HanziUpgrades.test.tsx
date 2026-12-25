import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GRADE_HANZI_VOCAB } from '../../data/hanziVocab';
import zhuyinDict from '../../data/zhuyinDict.json';
import type { Grade, PlayerProgress } from '../../types/quiz';
import { HanziPractice, TW_STROKE_DIFF_CHARS } from '../HanziPractice';

// 與 scripts/verify-question-accuracy.mjs 一致的簡體字檢查規則
const SIMPLIFIED_CHAR_RE =
  /[双学点东进隐为体国发实对关时这们经动过还样机现种当从头开问声车书电马鱼鸟龙鸡风飞饭饮馆岁气门间闻铁银铜钱锅钟乐习买亚产亲亿仅优会伟传伤伦侦侧侨俭债倾储儿兑党兰兴养兽写军农决况冻净减凑凭凯击凿刘则刚创删剂剑剧劝办务励劲劳势勋区医华协单卖卫厂厅历厉压厌厕厢厦厨县参变叙叠号叹吓吗吨听启呐呕员呛呜哑哗响唤啮啸喷丢]/;
const VALID_ZHUYIN_RE = /^(?:˙[ㄅ-ㄩ]+|[ㄅ-ㄩ]+[ˊˇˋ]?)$/;

/**
 * 經人工依教育部《國語辭典簡編本》核對之合法讀音差異表：
 * `zhuyinDict.chars` 收錄 `dict-revised.json` 首讀音（部分為古音或另一常見破音字讀法），
 * 此表顯式列舉並鎖定所有經核可之現代／語境讀音，避免誤植或拼寫錯誤混入字庫。
 */
const ALLOWED_MOE_HETERONYMS: Record<string, string> = {
  個: 'ㄍㄜˋ', // dict 首音 ˙ㄍㄜ；個人、每個 讀 ㄍㄜˋ
  教: 'ㄐㄧㄠˋ', // dict 首音 ㄐㄧㄠ；教室、教師 讀 ㄐㄧㄠˋ
  還: 'ㄏㄨㄢˊ', // dict 首音 ㄏㄞˊ；歸還、借還 讀 ㄏㄨㄢˊ
  興: 'ㄒㄧㄥˋ', // dict 首音 ㄒㄧㄥ；高興、興趣 讀 ㄒㄧㄥˋ
  漂: 'ㄆㄧㄠ', // dict 首音 ㄆㄧㄠˋ；漂流、漂浮 讀 ㄆㄧㄠ
  應: 'ㄧㄥˋ', // dict 首音 ㄧㄥ；回應、反應 讀 ㄧㄥˋ
  樂: 'ㄩㄝˋ', // dict 首音 ㄌㄜˋ；音樂、樂器 讀 ㄩㄝˋ
  種: 'ㄓㄨㄥˋ', // dict 首音 ㄓㄨㄥˇ；種樹、種花 讀 ㄓㄨㄥˋ
  曲: 'ㄑㄩ', // dict 首音 ㄑㄩˇ；彎曲、曲折 讀 ㄑㄩ
  調: 'ㄉㄧㄠˋ', // dict 首音 ㄊㄧㄠˊ；聲調、曲調 讀 ㄉㄧㄠˋ
  傳: 'ㄓㄨㄢˋ', // dict 首音 ㄔㄨㄢˊ；傳記、自傳 讀 ㄓㄨㄢˋ
  熟: 'ㄕㄨˊ', // dict 首音 ㄕㄡˊ；熟悉、成熟 讀 ㄕㄨˊ
};

function createBaseProgress(overrides: Partial<PlayerProgress> = {}): PlayerProgress {
  return {
    selectedGrade: 1,
    selectedSemester: 1,
    selectedSubject: 'all',
    selectedView: 'curriculum',
    coins: 100,
    exp: 0,
    level: 1,
    streakDays: 0,
    lastStudyDate: null,
    bestScore: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    unlockedAvatars: ['default'],
    selectedAvatar: 'default',
    nickname: '小勇者',
    wrongQuestionIds: [],
    stageStars: {},
    soundEnabled: false,
    practicedHanzi: {},
    ...overrides,
  } as PlayerProgress;
}

describe('P2-2: GRADE_HANZI_VOCAB curriculum integrity', () => {
  it('meets expanded grade counts aligned to 115 curriculum (G1>=195, G2>=195, G3>=95, G4-G6 unchanged)', () => {
    expect(GRADE_HANZI_VOCAB[1].length).toBeGreaterThanOrEqual(195);
    expect(GRADE_HANZI_VOCAB[2].length).toBeGreaterThanOrEqual(195);
    expect(GRADE_HANZI_VOCAB[3].length).toBeGreaterThanOrEqual(95);
    expect(GRADE_HANZI_VOCAB[4].length).toBe(31);
    expect(GRADE_HANZI_VOCAB[5].length).toBe(30);
    expect(GRADE_HANZI_VOCAB[6].length).toBe(30);
    const total = ([1, 2, 3, 4, 5, 6] as Grade[]).reduce(
      (sum, g) => sum + GRADE_HANZI_VOCAB[g].length,
      0,
    );
    expect(total).toBeGreaterThanOrEqual(580);
  });

  it('has zero duplicates, 100% Taiwan Traditional Chinese, valid MOE zhuyin, and matching phrase targets', () => {
    const dictChars = zhuyinDict.chars as Record<string, string>;
    for (const grade of [1, 2, 3, 4, 5, 6] as Grade[]) {
      const seen = new Set<string>();
      for (const entry of GRADE_HANZI_VOCAB[grade]) {
        expect(seen.has(entry.char), `G${grade} duplicate char: ${entry.char}`).toBe(false);
        seen.add(entry.char);

        expect(entry.char).toMatch(/^[\u4e00-\u9fff]$/);
        expect(entry.zhuyin, `G${grade} missing zhuyin for ${entry.char}`).toBeDefined();
        expect(entry.zhuyin!, `G${grade} invalid zhuyin for ${entry.char}`).toMatch(VALID_ZHUYIN_RE);

        const combined = `${entry.char}${entry.word}${entry.lesson ?? ''}`;
        expect(
          SIMPLIFIED_CHAR_RE.test(combined),
          `G${grade} simplified char found in ${entry.char}: ${combined}`,
        ).toBe(false);

        // 非臺灣慣用語檢查
        expect(combined).not.toContain('網絡');

        // 交叉核對 zhuyinDict.json
        const dictReading = dictChars[entry.char];
        expect(dictReading, `G${grade} char ${entry.char} missing from zhuyinDict.json`).toBeDefined();
        if (dictReading !== entry.zhuyin) {
          expect(
            ALLOWED_MOE_HETERONYMS[entry.char],
            `G${grade} unverified zhuyin diff for ${entry.char}: vocab=${entry.zhuyin}, dict=${dictReading}`,
          ).toBe(entry.zhuyin);
        }

        // 每個例詞都必須包含目標字
        const phrases = entry.word
          .split('、')
          .map((p) => p.replace(/（[^）]*）/g, '').trim())
          .filter(Boolean);
        expect(phrases.length, `G${grade} empty word phrases for ${entry.char}`).toBeGreaterThan(0);
        for (const phrase of phrases) {
          expect(
            phrase.includes(entry.char),
            `G${grade} phrase「${phrase}」missing target char「${entry.char}」`,
          ).toBe(true);
        }

        // G1-G6 必須具備學期與課次標籤
        expect([1, 2], `G${grade} missing semester for ${entry.char}`).toContain(entry.semester);
        expect(
          entry.lesson?.trim().length ?? 0,
          `G${grade} missing lesson for ${entry.char}`,
        ).toBeGreaterThan(0);
      }
    }
  });

  it('retains all 19 original Taiwan stroke-order diff chars and expands coverage to >= 55 chars', () => {
    const original = [
      '火', '田', '羊', '重', '門', '高', '鳥', '方', '必', '萬',
      '成', '為', '骨', '乃', '及', '裡', '過', '進', '遠',
    ];
    for (const ch of original) {
      expect(TW_STROKE_DIFF_CHARS.has(ch)).toBe(true);
    }
    expect(TW_STROKE_DIFF_CHARS.size).toBeGreaterThanOrEqual(55);
  });
});

describe('P2-2: HanziPractice filtering, search, unpracticed toggle, and pagination UI', () => {
  it('renders paginated page 1 (24 chars) for Grade 1 and navigates to page 2', () => {
    render(
      <HanziPractice
        progress={createBaseProgress({ selectedGrade: 1 })}
        onCompleteHanzi={vi.fn()}
      />,
    );

    const totalG1 = GRADE_HANZI_VOCAB[1].length;
    const expectedPages = Math.ceil(totalG1 / 24);
    expect(screen.getByText(`符合 ${totalG1} / ${totalG1} 字`)).toBeInTheDocument();
    expect(screen.getByText(`第 1 / ${expectedPages} 頁（共 ${totalG1} 字）`)).toBeInTheDocument();

    // 第一頁最後一字為第 24 字「湖」，第二頁首字為第 25 字「口」
    expect(screen.getByRole('button', { name: GRADE_HANZI_VOCAB[1][23].char })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: GRADE_HANZI_VOCAB[1][24].char })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '下一頁' }));
    expect(screen.getByText(`第 2 / ${expectedPages} 頁（共 ${totalG1} 字）`)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: GRADE_HANZI_VOCAB[1][24].char })).toBeInTheDocument();
  });

  it('auto-advances pagination when clicking 下一個字 → on the last character of page 1', () => {
    render(
      <HanziPractice
        progress={createBaseProgress({ selectedGrade: 1 })}
        onCompleteHanzi={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: GRADE_HANZI_VOCAB[1][23].char }));
    fireEvent.click(screen.getByRole('button', { name: '下一個字 →' }));

    const totalG1 = GRADE_HANZI_VOCAB[1].length;
    const expectedPages = Math.ceil(totalG1 / 24);
    expect(screen.getByText(`第 2 / ${expectedPages} 頁（共 ${totalG1} 字）`)).toBeInTheDocument();
  });

  it('filters by semester and lesson dropdown in Grade 1', () => {
    render(
      <HanziPractice
        progress={createBaseProgress({ selectedGrade: 1 })}
        onCompleteHanzi={vi.fn()}
      />,
    );

    const s2Entries = GRADE_HANZI_VOCAB[1].filter((e) => e.semester === 2);
    fireEvent.click(screen.getByRole('button', { name: '下學期' }));
    expect(
      screen.getByText(`符合 ${s2Entries.length} / ${GRADE_HANZI_VOCAB[1].length} 字`),
    ).toBeInTheDocument();

    const lessonSelect = screen.getByRole('combobox', { name: '篩選課次' });
    fireEvent.change(lessonSelect, { target: { value: '第一課 春天來了' } });
    const lessonCount = s2Entries.filter((e) => e.lesson === '第一課 春天來了').length;
    expect(
      screen.getByText(`符合 ${lessonCount} / ${GRADE_HANZI_VOCAB[1].length} 字`),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '春' })).toBeInTheDocument();
  });

  it('supports search by char/word, empty state reset, and 僅看尚未練過 toggle', () => {
    render(
      <HanziPractice
        progress={createBaseProgress({
          selectedGrade: 1,
          practicedHanzi: {
            一: { count: 2 },
            二: { count: 1 },
          },
        })}
        onCompleteHanzi={vi.fn()}
      />,
    );

    const totalG1 = GRADE_HANZI_VOCAB[1].length;

    // 僅看尚未練過
    fireEvent.click(screen.getByRole('button', { name: '僅看尚未練過' }));
    expect(screen.getByText(`符合 ${totalG1 - 2} / ${totalG1} 字`)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '一' })).not.toBeInTheDocument();

    // 以造詞關鍵字搜尋
    const searchInput = screen.getByRole('searchbox', { name: '搜尋國字或造詞' });
    fireEvent.change(searchInput, { target: { value: '小火龍' } });
    expect(screen.getByText(`符合 1 / ${totalG1} 字`)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '火' })).toBeInTheDocument();

    // 無結果狀態與一鍵重設
    fireEvent.change(searchInput, { target: { value: '不存在的怪字詞xyz' } });
    expect(screen.getByText('目前篩選條件下沒有符合的國字喔！')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '重設篩選條件' }));
    expect(screen.getByText(`符合 ${totalG1} / ${totalG1} 字`)).toBeInTheDocument();
  });

  it('hides the filter bar and pagination when initialChars custom list is provided', () => {
    render(
      <HanziPractice
        progress={createBaseProgress({ selectedGrade: 1 })}
        initialChars={['火', '山']}
        onCompleteHanzi={vi.fn()}
      />,
    );

    expect(screen.queryByRole('searchbox', { name: '搜尋國字或造詞' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '上學期' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '下一頁' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '火' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '山' })).toBeInTheDocument();
  });

  it('shows clickable 跨冊復現 badges, jumps cleanly to target grade/semester, and hides before reveal in blind/dictation modes', () => {
    render(
      <HanziPractice
        progress={createBaseProgress({ selectedGrade: 1 })}
        onCompleteHanzi={vi.fn()}
      />,
    );

    // 定位一年級「村」（位於第 2 頁，或直接以搜尋找到後清除搜尋）
    const g1CunIdx = GRADE_HANZI_VOCAB[1].findIndex((e) => e.char === '村');
    const g1CunPage = Math.floor(g1CunIdx / 24) + 1;
    for (let p = 1; p < g1CunPage; p++) {
      fireEvent.click(screen.getByRole('button', { name: '下一頁' }));
    }
    fireEvent.click(screen.getByRole('button', { name: '村' }));

    expect(screen.getByText('跨冊復現：')).toBeInTheDocument();
    const jumpBtn = screen.getByRole('button', {
      name: '跳至 二上・第十二課 我愛冬天 練習「村」',
    });
    expect(jumpBtn).toBeInTheDocument();

    // 空白盲寫與聽寫小考揭曉前隱藏跨冊復現徽章，避免洩題
    fireEvent.click(screen.getByRole('button', { name: '3. 空白盲寫' }));
    expect(screen.queryByText('跨冊復現：')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '4. 聽寫小考' }));
    expect(screen.queryByText('跨冊復現：')).not.toBeInTheDocument();

    // 切回看筆順後點擊跨冊徽章跳轉至二年級上學期（保留全部課次）
    fireEvent.click(screen.getByRole('button', { name: '1. 看筆順' }));
    fireEvent.click(
      screen.getByRole('button', {
        name: '跳至 二上・第十二課 我愛冬天 練習「村」',
      }),
    );

    expect(screen.getByRole('button', { name: '上學期' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('combobox', { name: '篩選課次' })).toHaveValue('all');
    expect(
      screen.getByText('上學期・第十二課 我愛冬天'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '村' })).toBeInTheDocument();
  });

  it('shows 課本出處 badges in custom list mode and jumps to textbook bank on click', () => {
    render(
      <HanziPractice
        progress={createBaseProgress({ selectedGrade: 1 })}
        initialChars={['陪']}
        onCompleteHanzi={vi.fn()}
      />,
    );

    expect(screen.getByText('課本出處：')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '跳至 一上・第二課 大風吹 練習「陪」' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '跳至 二上・第九課 大象有多重？ 練習「陪」' }),
    ).toBeInTheDocument();
    const g3JumpBtn = screen.getByRole('button', {
      name: '跳至 三下・第一課 許願 練習「陪」',
    });
    expect(g3JumpBtn).toBeInTheDocument();

    fireEvent.click(g3JumpBtn);
    expect(screen.getByRole('button', { name: '下學期' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('combobox', { name: '篩選課次' })).toHaveValue('all');
    expect(screen.getByText('下學期・第一課 許願')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: '搜尋國字或造詞' })).toBeInTheDocument();
  });

  it('displays G4-G6 publisher labels and detailed semester/lesson cross-grade badges for 推', () => {
    render(
      <HanziPractice
        progress={createBaseProgress({ selectedGrade: 1 })}
        onCompleteHanzi={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: '4 年級（康軒）' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '5 年級（康軒）' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '6 年級（南一）' })).toBeInTheDocument();

    // 定位一年級「推」並驗證顯示詳細的五年級學期與課次
    const g1TuiIdx = GRADE_HANZI_VOCAB[1].findIndex((e) => e.char === '推');
    const g1TuiPage = Math.floor(g1TuiIdx / 24) + 1;
    for (let p = 1; p < g1TuiPage; p++) {
      fireEvent.click(screen.getByRole('button', { name: '下一頁' }));
    }
    fireEvent.click(screen.getByRole('button', { name: '推' }));

    const g5JumpBtn = screen.getByRole('button', {
      name: '跳至 五上・學習地圖二 練習「推」',
    });
    expect(g5JumpBtn).toBeInTheDocument();
    fireEvent.click(g5JumpBtn);

    expect(screen.getByRole('button', { name: '上學期' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('上學期・學習地圖二')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '推' })).toBeInTheDocument();
  });
});
