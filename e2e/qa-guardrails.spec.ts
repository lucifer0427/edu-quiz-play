import { expect, test, type Page } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'tablet-landscape-1024x768', width: 1024, height: 768 },
  { name: 'ipad-portrait-834x1194', width: 834, height: 1194 },
  { name: 'tablet-portrait-768x1024', width: 768, height: 1024 },
  { name: 'mobile-500x844', width: 500, height: 844 },
  { name: 'mobile-390x844', width: 390, height: 844 },
  { name: 'mobile-small-360x740', width: 360, height: 740 },
] as const;

interface PageHealthTracker {
  errors: string[];
  dispose: () => void;
}

function attachHealthTracker(page: Page, baseOrigin: string): PageHealthTracker {
  const errors: string[] = [];

  const onPageError = (err: Error) => {
    errors.push(`[pageerror] ${err.message}`);
  };
  const onConsole = (msg: import('@playwright/test').ConsoleMessage) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      // 忽略沙盒離線封鎖外部字型/CDN 的錯誤，嚴格攔截同源錯誤
      const locUrl = msg.location().url || '';
      if (locUrl && !locUrl.startsWith(baseOrigin)) return;
      errors.push(`[console.error] ${text}`);
    }
  };
  const onResponse = (res: import('@playwright/test').Response) => {
    const url = res.url();
    if (url.startsWith(baseOrigin) && res.status() >= 400) {
      errors.push(`[http ${res.status()}] ${url}`);
    }
  };

  page.on('pageerror', onPageError);
  page.on('console', onConsole);
  page.on('response', onResponse);

  return {
    errors,
    dispose: () => {
      page.off('pageerror', onPageError);
      page.off('console', onConsole);
      page.off('response', onResponse);
    },
  };
}

async function assertNoHorizontalOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `${label}: horizontal overflow detected (scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth})`,
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

async function assertCoreTouchTargets(page: Page, label: string) {
  const violations = await page.evaluate(() => {
    const ctaTexts = ['先學觀念', '直接測驗', '開始挑戰', '朗讀本幕', '注音：開', '注音：關'];
    const issues: string[] = [];
    const buttons = Array.from(document.querySelectorAll('button'));
    for (const btn of buttons) {
      const rect = btn.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const style = window.getComputedStyle(btn);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const text = (btn.innerText || btn.getAttribute('aria-label') || '').trim();
      const isCoreCta = ctaTexts.some((t) => text.includes(t));
      if (isCoreCta && rect.height < 42) {
        issues.push(`core CTA "${text}" height=${Math.round(rect.height)}px (< 44px target)`);
      }
    }
    return issues;
  });
  expect(violations, `${label}: touch target issues -> ${violations.join('; ')}`).toEqual([]);
}

async function assertNoZhuyinClipping(page: Page, label: string) {
  const result = await page.evaluate(() => {
    const rubies = Array.from(document.querySelectorAll('ruby'));
    const issues: string[] = [];
    for (const ruby of rubies) {
      const rt = ruby.querySelector('rt');
      if (!rt) continue;
      const rtRect = rt.getBoundingClientRect();
      if (rtRect.width === 0 || rtRect.height === 0) continue;

      // 找到最近的 overflow 裁切祖先容器
      let parent: HTMLElement | null = ruby.parentElement;
      while (parent && parent !== document.body) {
        const style = window.getComputedStyle(parent);
        const clipsY =
          style.overflowY === 'hidden' ||
          style.overflowY === 'clip';
        const clipsX =
          style.overflowX === 'hidden' ||
          style.overflowX === 'clip';
        if (clipsY || clipsX) {
          const pRect = parent.getBoundingClientRect();
          if (clipsY && rtRect.top < pRect.top - 2) {
            issues.push(
              `rt "${rt.textContent}" top clipped (${Math.round(rtRect.top)} < ${Math.round(pRect.top)}) in ${parent.tagName}.${parent.className}`,
            );
          }
          if (clipsX && rtRect.right > pRect.right + 2) {
            issues.push(
              `rt "${rt.textContent}" right clipped (${Math.round(rtRect.right)} > ${Math.round(pRect.right)}) in ${parent.tagName}.${parent.className}`,
            );
          }
          break;
        }
        parent = parent.parentElement;
      }
    }
    return { rubyCount: rubies.length, issues };
  });

  expect(result.rubyCount, `${label}: expected <ruby> tags when Zhuyin is ON`).toBeGreaterThan(0);
  expect(result.issues, `${label}: Zhuyin clipping -> ${result.issues.slice(0, 5).join('; ')}`).toEqual([]);
}

async function waitForHomeReady(page: Page) {
  await expect(page.getByRole('heading', { name: '知識大冒險' })).toBeVisible();
  // 等待課程卡片載入完成（避免在骨架屏狀態即結束檢查）
  await expect(
    page.getByRole('button', { name: /先學觀念|開始挑戰/ }).first(),
  ).toBeVisible();
}

test.describe('EduQuiz Play QA Guardrails', () => {
  test('1. 五視口版面紅線與健康度檢查（0 Console/404 錯誤、0 水平溢出、核心按鈕觸控達標）', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);

    try {
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/', { waitUntil: 'domcontentloaded' });
        await waitForHomeReady(page);
        await assertNoHorizontalOverflow(page, vp.name);
        await assertCoreTouchTargets(page, vp.name);
      }
      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });

  test('2. 核心學習閉環、注音開啟防裁切、主要模組煙霧巡檢與重整持久化', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);

    try {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await waitForHomeReady(page);

      // 切換年級確認資料即時載入且不閃現錯誤
      const g3Btn = page.getByRole('button', { name: /三年級/ }).first();
      if (await g3Btn.isVisible().catch(() => false)) {
        await g3Btn.click();
        await waitForHomeReady(page);
      }

      // 進入微課程：所有課綱關卡現預設開啟通用純 HTML 互動解說，切換簡潔卡片版複測 React 版 <rt> 與分幕
      await page.getByRole('button', { name: /先學觀念/ }).first().click();
      const toCardBtn = page.getByRole('button', { name: '切回簡潔卡片版' });
      await toCardBtn.waitFor({ state: 'visible', timeout: 5000 });
      await toCardBtn.click();
      await expect(page.getByRole('button', { name: '下一幕' })).toBeVisible();

      const zhuyinOffBtn = page.getByRole('button', { name: '注音：關' });
      if (await zhuyinOffBtn.isVisible().catch(() => false)) {
        await zhuyinOffBtn.click();
      }
      await expect(page.getByRole('button', { name: '注音：開' })).toBeVisible();
      await assertNoZhuyinClipping(page, 'LessonPlayer desktop Zhuyin ON');
      await assertNoHorizontalOverflow(page, 'LessonPlayer desktop Zhuyin ON');

      // 平板直向（768px）複測注音開啟狀態
      await page.setViewportSize({ width: 768, height: 1024 });
      await assertNoZhuyinClipping(page, 'LessonPlayer 768x1024 Zhuyin ON');
      await assertNoHorizontalOverflow(page, 'LessonPlayer 768x1024 Zhuyin ON');
      await page.setViewportSize({ width: 1280, height: 800 });

      // 切換下一幕確認步驟／示範題渲染正常
      await page.getByRole('button', { name: '下一幕' }).click();
      await assertNoHorizontalOverflow(page, 'LessonPlayer scene 2');
      await page.getByRole('button', { name: '返回地圖' }).click();
      await waitForHomeReady(page);

      // 進入闖關答題並撤退，確認互動回饋正常
      const quizBtn = page.getByRole('button', { name: /直接測驗|開始挑戰/ }).first();
      await quizBtn.click();
      await expect(page.getByRole('button', { name: '撤退' })).toBeVisible();
      const firstOption = page.locator('section button.btn-3d').first();
      await expect(firstOption).toBeVisible();
      await firstOption.click();
      await expect(page.getByText(/答對|答錯|解析|下一題|再試/).first()).toBeVisible();

      await page.getByRole('button', { name: '撤退' }).click();
      const confirmRetreat = page.getByRole('button', { name: '確定撤退' });
      if (await confirmRetreat.isVisible().catch(() => false)) {
        await confirmRetreat.click();
      }
      await waitForHomeReady(page);

      // 核心模組煙霧巡檢：重點整理（含 A4 列印模式）、考前與錯題（錯題本＋模擬考）、工具箱（手寫國字、英雄商店、雙人對戰）、家長中心與授權聲明
      await page.getByRole('button', { name: '重點整理' }).first().click();
      await expect(page.getByText(/重點整理中心/)).toBeVisible();
      await assertNoHorizontalOverflow(page, 'StudyGuideHub');
      await page.getByRole('button', { name: '開啟重點' }).first().click();
      await expect(page.getByText(/一分鐘核心重點/)).toBeVisible();
      await assertNoHorizontalOverflow(page, 'StudyGuideUnitView');

      // 驗證 A4 列印版隱藏導覽列並顯示 StudyGuidePrintSheet
      await page.emulateMedia({ media: 'print' });
      await expect(page.locator('[data-testid="study-guide-print-sheet"]')).toBeVisible();
      await page.emulateMedia({ media: 'screen' });

      await page.getByRole('button', { name: /考前與錯題/ }).first().click();
      await expect(page.getByText(/記憶樹錯題本/).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, 'WrongBook');

      await page.getByRole('button', { name: /考前複習與模擬考/ }).first().click();
      await expect(page.getByText(/模擬測驗|考前複習/).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, 'ExamReview');

      await page.getByRole('button', { name: '工具箱' }).first().click();
      await expect(page.getByText(/學習工具箱/)).toBeVisible();
      await assertNoHorizontalOverflow(page, 'ToolkitHub');

      await page.getByRole('button', { name: '開始練字' }).first().click();
      await expect(page.getByText(/平板手寫國字練字坊/)).toBeVisible();
      await assertNoHorizontalOverflow(page, 'HanziPractice');

      await page.getByRole('button', { name: '返回工具箱' }).click();
      await page.getByRole('button', { name: '逛逛商店' }).first().click();
      await expect(page.getByText(/家長管理鎖|家庭獎勵兌換券/).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, 'HeroShop');

      await page.getByRole('button', { name: '返回工具箱' }).click();
      await page.getByRole('button', { name: '進入對戰' }).first().click();
      const duoDialog = page.getByRole('dialog', { name: '雙人同機對戰大廳' });
      await expect(duoDialog).toBeVisible();
      await assertNoHorizontalOverflow(page, 'SiblingDuoArena');
      await page.keyboard.press('Escape');
      await expect(duoDialog).toBeHidden();

      // 家長與教師中心（老師出題管理須受 ParentGateModal 保護）＋授權聲明
      await page.getByRole('button', { name: '開啟家長與教師中心' }).click();
      await expect(page.getByRole('dialog', { name: '家長與教師中心' })).toBeVisible();
      await page.getByRole('button', { name: /老師出題管理/ }).click();
      await expect(page.getByRole('dialog', { name: '家長身份驗證' })).toBeVisible();
      await page.keyboard.press('Escape');

      await page.getByRole('button', { name: /授權與著作權聲明/ }).click();
      await expect(page.getByRole('dialog', { name: '授權與著作權聲明' })).toBeVisible();
      await expect(page.getByText(/CC BY-ND 3.0 TW/).first()).toBeVisible();
      await page.keyboard.press('Escape');

      // 確認 localStorage 進度存在且重新整理後無錯誤、狀態保留
      const storageKeys = await page.evaluate(() => Object.keys(window.localStorage));
      expect(storageKeys.length, 'Expected persisted state in localStorage').toBeGreaterThan(0);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await waitForHomeReady(page);
      const storageKeysAfter = await page.evaluate(() => Object.keys(window.localStorage));
      expect(storageKeysAfter.length).toBeGreaterThan(0);

      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });

  test('3. 純 HTML 互動解說（六上數學＋六上自然）：三視口、注音同步防裁切、分類解鎖測驗與卡片版切換', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);

    try {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await waitForHomeReady(page);

      // 切換至六年級・上學期・數學（限定 main 內避免誤點頂部「數學教具」）
      const main = page.locator('main');
      await main.getByRole('button', { name: /六年級/ }).first().click();
      await main.getByRole('button', { name: '上學期' }).first().click();
      await main.getByRole('button', { name: /^數學/ }).first().click();
      await waitForHomeReady(page);

      // 開啟六上數學「第七單元 圓面積與扇形面積」互動解說
      const mathHeading = main.getByRole('heading', { name: /圓面積與扇形面積/ }).first();
      await expect(mathHeading).toBeVisible();
      const mathCard = mathHeading.locator('xpath=ancestor::article[1]').first();
      await mathCard.getByRole('button', { name: /先學觀念|複習觀念/ }).first().click();

      const mathFrame = page.frameLocator('iframe[title*="圓面積與扇形面積"]');
      await expect(mathFrame.getByRole('button', { name: /2\. 切拼實驗/ })).toBeVisible();

      // 互動操作：切到切拼實驗並點 32 等分
      await mathFrame.getByRole('button', { name: /2\. 切拼實驗/ }).click();
      await mathFrame.getByRole('button', { name: '32 等分' }).click();
      await expect(mathFrame.getByText(/目前切 32 等分/)).toBeVisible();

      // 外框開啟注音：驗證 iframe 內動態渲染 <ruby>/<rt> 且零裁切
      await page.getByRole('button', { name: '注音：關' }).click();
      await expect(page.getByRole('button', { name: '注音：開' })).toBeVisible();
      const mathIframeHandle = await page.locator('iframe[title*="圓面積與扇形面積"]').elementHandle();
      const mathContentFrame = await mathIframeHandle?.contentFrame();
      expect(mathContentFrame).not.toBeNull();
      await mathContentFrame!.waitForSelector('ruby rt');

      const rtClipIssues = await mathContentFrame!.evaluate(() => {
        const rubies = Array.from(document.querySelectorAll('ruby'));
        const issues: string[] = [];
        for (const ruby of rubies) {
          const rt = ruby.querySelector('rt');
          if (!rt) continue;
          const rtRect = rt.getBoundingClientRect();
          if (rtRect.width === 0 || rtRect.height === 0) continue;
          let parent: HTMLElement | null = ruby.parentElement;
          while (parent && parent !== document.body) {
            const st = window.getComputedStyle(parent);
            if (st.overflowY === 'hidden' || st.overflowY === 'clip') {
              const pRect = parent.getBoundingClientRect();
              if (rtRect.top < pRect.top - 2) {
                issues.push(`rt "${rt.textContent}" top clipped`);
              }
              break;
            }
            parent = parent.parentElement;
          }
        }
        return issues;
      });
      expect(rtClipIssues).toEqual([]);

      for (const vp of [
        { name: 'explainer-1280x800', width: 1280, height: 800 },
        { name: 'explainer-768x1024', width: 768, height: 1024 },
        { name: 'explainer-390x844', width: 390, height: 844 },
      ]) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await assertNoHorizontalOverflow(page, vp.name);
        const innerOverflow = await mathContentFrame!.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          innerOverflow.scrollWidth,
          `${vp.name} iframe horizontal overflow`,
        ).toBeLessThanOrEqual(innerOverflow.innerWidth + 1);
      }

      // 驗證手動切回簡潔卡片版與切回互動解說版
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.getByRole('button', { name: '切回簡潔卡片版' }).click();
      await expect(page.getByRole('button', { name: '切回互動解說版' })).toBeVisible();
      await expect(page.getByRole('button', { name: '下一幕' })).toBeVisible();
      await page.getByRole('button', { name: '切回互動解說版' }).click();
      await expect(mathFrame.getByRole('heading', { name: /圓面積與扇形面積/ })).toBeVisible();

      // 返回地圖切換自然科，開啟「2.熱的傳播方式」
      await page.getByRole('button', { name: '返回地圖' }).click();
      await waitForHomeReady(page);
      await main.getByRole('button', { name: /^自然/ }).first().click();
      await waitForHomeReady(page);

      const sciHeading = main.getByRole('heading', { name: /熱的傳播方式/ }).first();
      await expect(sciHeading).toBeVisible();
      const sciCard = sciHeading.locator('xpath=ancestor::article[1]').first();
      await sciCard.getByRole('button', { name: /先學觀念|複習觀念/ }).first().click();

      const sciFrame = page.frameLocator('iframe[title*="熱的傳播方式"]');
      await expect(sciFrame.getByRole('button', { name: /2\. 熱對流/ })).toBeVisible();
      await sciFrame.getByRole('button', { name: /2\. 熱對流/ }).click();
      await sciFrame.getByRole('radio', { name: /加熱試管頂部/ }).click();
      await expect(sciFrame.getByText(/冰塊不融/)).toBeVisible();

      // 進入第 5 拍 6 題生活分類挑戰，全對解鎖並一鍵進入實戰驗證
      await sciFrame.getByRole('button', { name: /5\. 生活分類挑戰/ }).click();
      const pairs: Array<[string, string]> = [
        ['h1', 'conduction'],
        ['h2', 'convection'],
        ['h3', 'radiation'],
        ['h4', 'radiation'],
        ['h5', 'convection'],
        ['h6', 'conduction'],
      ];
      for (const [itemId, catId] of pairs) {
        await sciFrame.locator(`[data-item-id="${itemId}"]`).click();
        await sciFrame.locator(`[data-bucket-btn="${catId}"]`).click();
      }

      const startQuizBtn = sciFrame.getByRole('button', { name: /完成學習，進入實戰驗證/ });
      await expect(startQuizBtn).toBeVisible();
      await startQuizBtn.click();
      await expect(page.getByRole('button', { name: '撤退' })).toBeVisible();

      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });

  test('4. 離線 503 自動降級：互動解說無法載入時自動切回簡潔卡片版且不發生站中站', async ({
    page,
    context,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const errors: string[] = [];
    let sawExplainer503 = false;
    const isMathExplainerUrl = (u: string | URL) => {
      try {
        const parsed = typeof u === 'string' ? new URL(u) : u;
        return parsed.pathname.endsWith('/papermorph/g6-math-circle-area/');
      } catch {
        return false;
      }
    };
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (res) => {
      const url = res.url();
      if (isMathExplainerUrl(url) && res.status() === 503) {
        sawExplainer503 = true;
        return;
      }
      if (url.startsWith(origin) && res.status() >= 400) {
        errors.push(`[http ${res.status()}] ${url}`);
      }
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await waitForHomeReady(page);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller));

    await context.route(isMathExplainerUrl, (route) =>
      route.abort('internetdisconnected'),
    );

    try {
      const main = page.locator('main');
      await main.getByRole('button', { name: /六年級/ }).first().click();
      await main.getByRole('button', { name: '上學期' }).first().click();
      await main.getByRole('button', { name: /^數學/ }).first().click();
      await waitForHomeReady(page);

      const mathHeading = main.getByRole('heading', { name: /圓面積與扇形面積/ }).first();
      const mathCard = mathHeading.locator('xpath=ancestor::article[1]').first();
      await mathCard.getByRole('button', { name: /先學觀念|複習觀念/ }).first().click();

      await expect(page.getByText(/已自動切回簡潔卡片版/)).toBeVisible();
      await expect(page.getByRole('button', { name: '下一幕' })).toBeVisible();
      await expect(page.getByRole('heading', { name: '知識大冒險' })).toHaveCount(1);
      expect(sawExplainer503).toBe(true);
      expect(errors).toEqual([]);
    } finally {
      await context.unroute(isMathExplainerUrl);
    }
  });

  test('5. 跨年級「精選旗艦互動」總覽＋五下數學（比率與百分率）與六上自然（神奇的電磁鐵）互動驗證', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);

    try {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await waitForHomeReady(page);

      const main = page.locator('main');
      await main.getByRole('button', { name: /精選旗艦互動/ }).click();
      await expect(main.getByRole('heading', { name: /精選旗艦互動解說（共 \d+ 單元）/ })).toBeVisible();
      await expect(main.getByText('旗艦互動解說').first()).toBeVisible();

      // 開啟五下數學「第8章 比率與百分率」
      const ratioHeading = main.getByRole('heading', { name: /比率與百分率/ }).first();
      await expect(ratioHeading).toBeVisible();
      const ratioCard = ratioHeading.locator('xpath=ancestor::article[1]').first();
      await ratioCard.getByRole('button', { name: /先學觀念|複習觀念/ }).first().click();

      const ratioFrame = page.frameLocator('iframe[title*="比率與百分率"]');
      await expect(ratioFrame.getByRole('button', { name: /2\. 打折與減價/ })).toBeVisible();
      await ratioFrame.getByRole('button', { name: /2\. 打折與減價/ }).click();
      await ratioFrame.getByRole('radio', { name: '20% off' }).click();
      await expect(ratioFrame.getByText(/800 × 0\.8 = 640 元/)).toBeVisible();
      await ratioFrame.getByRole('button', { name: /4\. 整除換算/ }).click();
      await expect(ratioFrame.getByText(/把分母擴分成 100/)).toBeVisible();

      // 返回地圖重新進入總覽，開啟六上自然「2.神奇的電磁鐵」
      await page.getByRole('button', { name: '返回地圖' }).click();
      await waitForHomeReady(page);
      await main.getByRole('button', { name: /精選旗艦互動/ }).click();
      const emHeading = main.getByRole('heading', { name: /神奇的電磁鐵/ }).first();
      await expect(emHeading).toBeVisible();
      const emCard = emHeading.locator('xpath=ancestor::article[1]').first();
      await emCard.getByRole('button', { name: /先學觀念|複習觀念/ }).first().click();

      const emFrame = page.frameLocator('iframe[title*="神奇的電磁鐵"]');
      await expect(emFrame.getByRole('button', { name: /2\. 磁極反轉/ })).toBeVisible();
      await emFrame.getByRole('button', { name: /2\. 磁極反轉/ }).click();
      await emFrame.getByRole('radio', { name: '兩項同時都改' }).click();
      await expect(emFrame.getByText(/磁極維持不變/)).toBeVisible();

      await emFrame.getByRole('button', { name: /3\. 磁力強弱/ }).click();
      await emFrame.getByRole('radio', { name: '2 顆串聯＋軟鐵棒' }).click();
      await expect(emFrame.getByText(/吸起 12 根/)).toBeVisible();

      // 完成第 5 拍 6 題電磁鐵分類檢查點解鎖測驗
      await emFrame.getByRole('button', { name: /5\. 實驗控制挑戰/ }).click();
      const emPairs: Array<[string, string]> = [
        ['e1', 'stronger'],
        ['e2', 'stronger'],
        ['e3', 'flip-pole'],
        ['e4', 'flip-pole'],
        ['e5', 'no-magnet'],
        ['e6', 'no-magnet'],
      ];
      for (const [itemId, catId] of emPairs) {
        await emFrame.locator(`[data-item-id="${itemId}"]`).click();
        await emFrame.locator(`[data-bucket-btn="${catId}"]`).click();
      }
      await expect(emFrame.getByRole('button', { name: /完成學習，進入實戰驗證/ })).toBeVisible();

      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });

  test('6. 第二波跨格式互動解說：五下社會（開港通商熱點地圖）與一上國語（預設注音繪本找一找）', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);

    try {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await waitForHomeReady(page);

      const main = page.locator('main');
      await main.getByRole('button', { name: /精選旗艦互動/ }).click();
      await expect(main.getByRole('heading', { name: /精選旗艦互動解說（共 \d+ 單元）/ })).toBeVisible();

      // 五下社會：開港通商互動地圖熱點探索
      const socHeading = main.getByRole('heading', { name: /開港通商/ }).first();
      await expect(socHeading).toBeVisible();
      const socCard = socHeading.locator('xpath=ancestor::article[1]').first();
      await socCard.getByRole('button', { name: /先學觀念|複習觀念/ }).first().click();

      const socFrame = page.frameLocator('iframe[title*="開港通商"]');
      await expect(socFrame.locator('[data-hotspot-btn="tamsui"]')).toBeVisible();
      await socFrame.locator('[data-hotspot-btn="anping"]').click();
      await expect(socFrame.getByText(/南部：安平港（臺南）/)).toBeVisible();
      await expect(socFrame.getByText(/已探索 2 \/ 4 個重點/)).toBeVisible();
      await socFrame.getByRole('button', { name: /3\. 醫療與教育/ }).click();
      await socFrame.getByRole('radio', { name: /南部：馬雅各與巴克禮/ }).click();
      await expect(socFrame.getByText(/臺灣府城教會報/)).toBeVisible();

      // 返回地圖進入總覽，開啟一上國語「第四課找一找」驗證自動預設注音＋熱點找物＋<rt> 零裁切
      await page.getByRole('button', { name: '返回地圖' }).click();
      await waitForHomeReady(page);
      await main.getByRole('button', { name: /精選旗艦互動/ }).click();
      const g1Heading = main.getByRole('heading', { name: /找一找/ }).first();
      await expect(g1Heading).toBeVisible();
      const g1Card = g1Heading.locator('xpath=ancestor::article[1]').first();
      await g1Card.getByRole('button', { name: /先學觀念|複習觀念/ }).first().click();

      await expect(page.getByRole('button', { name: '注音：開' })).toBeVisible();
      const g1IframeHandle = await page.locator('iframe[title*="找一找"]').elementHandle();
      const g1ContentFrame = await g1IframeHandle?.contentFrame();
      expect(g1ContentFrame).not.toBeNull();
      await g1ContentFrame!.waitForSelector('ruby rt');

      const rtClipIssues = await g1ContentFrame!.evaluate(() => {
        const rubies = Array.from(document.querySelectorAll('ruby'));
        const issues: string[] = [];
        for (const ruby of rubies) {
          const rt = ruby.querySelector('rt');
          if (!rt) continue;
          const rtRect = rt.getBoundingClientRect();
          if (rtRect.width === 0 || rtRect.height === 0) continue;
          let parent: HTMLElement | null = ruby.parentElement;
          while (parent && parent !== document.body) {
            const st = window.getComputedStyle(parent);
            if (st.overflowY === 'hidden' || st.overflowY === 'clip') {
              const pRect = parent.getBoundingClientRect();
              if (rtRect.top < pRect.top - 2) {
                issues.push(`rt "${rt.textContent}" top clipped`);
              }
              break;
            }
            parent = parent.parentElement;
          }
        }
        return issues;
      });
      expect(rtClipIssues).toEqual([]);

      const g1Frame = page.frameLocator('iframe[title*="找一找"]');
      await g1Frame.locator('[data-hotspot-btn="tree"]').click();
      await expect(g1Frame.getByText(/已探索 2 \/ 4 個重點/)).toBeVisible();
      await g1Frame.getByRole('button', { name: /4\. 找詞小挑戰/ }).click();
      const g1Pairs: Array<[string, string]> = [
        ['w1', 'ri'],
        ['w2', 'ri'],
        ['w3', 'mu-tree'],
        ['w4', 'mu-tree'],
        ['w5', 'mu-eye'],
        ['w6', 'mu-eye'],
      ];
      for (const [itemId, catId] of g1Pairs) {
        await g1Frame.locator(`[data-item-id="${itemId}"]`).click();
        await g1Frame.locator(`[data-bucket-btn="${catId}"]`).click();
      }
      await expect(g1Frame.getByRole('button', { name: /完成學習，進入實戰驗證/ })).toBeVisible();

      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });

  test('7. 第一層通用純 HTML 互動解說引擎：非旗艦關卡渲染與 3D 立體觀察交接', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);

    try {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await waitForHomeReady(page);

      const main = page.locator('main');
      // 切到三年級上學期數學，檢查含 3D 的非旗艦關卡「第5章 角與形狀」走 universal 引擎
      await main.getByRole('button', { name: '三年級' }).click();
      await main.getByRole('button', { name: '上學期' }).click();
      await main.getByRole('button', { name: /數學/ }).click();

      const angleHeading = main.getByRole('heading', { name: /角與形狀/ }).first();
      await expect(angleHeading).toBeVisible();
      const angleCard = angleHeading.locator('xpath=ancestor::article[1]').first();
      await expect(angleCard.getByText(/附互動解說/)).toBeVisible();
      await angleCard.getByRole('button', { name: /先學觀念|複習觀念/ }).first().click();

      const univIframe = page.locator('iframe[src*="papermorph/universal/"]');
      await expect(univIframe).toBeVisible();
      const uFrame = page.frameLocator('iframe[src*="papermorph/universal/"]');
      await expect(uFrame.getByRole('button', { name: /1\. 看懂原理/ })).toBeVisible();
      await uFrame.getByRole('button', { name: /立體觀察/ }).click();
      await uFrame.getByRole('button', { name: /開啟 3D 立體模型/ }).click();

      // 驗證自動切至卡片模式的 3D 立體觀察
      await expect(page.getByRole('button', { name: '切回互動解說版' })).toBeVisible();

      // 返回地圖切換至「綜合冒險」，驗證舊版 8 關也走 universal 純 HTML 互動解說引擎
      await page.getByRole('button', { name: '返回地圖' }).click();
      await waitForHomeReady(page);
      await main.getByRole('button', { name: '綜合冒險' }).click();
      const classicHeading = main.getByRole('heading', { name: '加減法草原' }).first();
      await expect(classicHeading).toBeVisible();
      const classicCard = classicHeading.locator('xpath=ancestor::article[1]').first();
      await expect(classicCard.getByText(/附互動解說/)).toBeVisible();
      await classicCard.getByRole('button', { name: /先學觀念|複習觀念/ }).first().click();
      await expect(page.locator('iframe[src*="papermorph/universal/"]')).toBeVisible();

      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });

  test('8. Review 修復回歸驗證：假分數 7/5、四位數 2768 千位、光的折射子模式與動態回饋注音', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);

    try {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await waitForHomeReady(page);
      const main = page.locator('main');

      // 1) 四上數學「第4章 假分數與帶分數」：不可截斷成 5/5，須顯示 7/5 與 1又2/5
      await main.getByRole('button', { name: '四年級' }).click();
      await main.getByRole('button', { name: '上學期' }).click();
      await main.getByRole('button', { name: /^數學/ }).first().click();
      const fracHeading = main.getByRole('heading', { name: /假分數與帶分數/ }).first();
      await expect(fracHeading).toBeVisible();
      const fracCard = fracHeading.locator('xpath=ancestor::article[1]').first();
      await fracCard.getByRole('button', { name: /先學觀念|複習觀念/ }).first().click();

      const fracFrame = page.frameLocator('iframe[src*="papermorph/universal/"]');
      await expect(fracFrame.getByText(/7\/5（1又2\/5）/).first()).toBeVisible();

      // 驗證動態注音回饋（P2-1）：開啟注音後切到小試身手、點選排除與錯誤回饋
      await page.getByRole('button', { name: '注音：關' }).click();
      await expect(page.getByRole('button', { name: '注音：開' })).toBeVisible();
      await fracFrame.getByRole('button', { name: /小試身手/ }).click();
      await fracFrame.getByRole('button', { name: /小智老師幫我排除一個選項/ }).click();
      await expect(fracFrame.locator('button.is-eliminated')).toBeDisabled();

      const wrongOpt = fracFrame.locator('button[data-warmup-opt]:not([disabled])').first();
      await wrongOpt.click();
      const fracIframeHandle = await page.locator('iframe[src*="papermorph/universal/"]').elementHandle();
      const fracContentFrame = await fracIframeHandle?.contentFrame();
      expect(fracContentFrame).not.toBeNull();
      await fracContentFrame!.waitForSelector('.univ-feedback ruby rt');

      // 2) 三上數學「第2章 10000 以內的加減」：須顯示 千位 與 2768（不可截斷為 999）
      await page.getByRole('button', { name: '返回地圖' }).click();
      await waitForHomeReady(page);
      await main.getByRole('button', { name: '三年級' }).click();
      await main.getByRole('button', { name: '上學期' }).click();
      await main.getByRole('button', { name: /^數學/ }).first().click();
      const pvHeading = main.getByRole('heading', { name: /10000 以內的加減/ }).first();
      await expect(pvHeading).toBeVisible();
      const pvCard = pvHeading.locator('xpath=ancestor::article[1]').first();
      await pvCard.getByRole('button', { name: /先學觀念|複習觀念/ }).first().click();

      const pvFrame = page.frameLocator('iframe[src*="papermorph/universal/"]');
      await expect(pvFrame.getByText(/2768 ＝ 2 個千/).first()).toBeVisible();
      await expect(pvFrame.getByText(/千位：2/).first()).toBeVisible();

      // 3) 五上自然「3.光的折射」：須渲染折射實驗室，不可退回反射角預設
      await page.getByRole('button', { name: '返回地圖' }).click();
      await waitForHomeReady(page);
      await main.getByRole('button', { name: '五年級' }).click();
      await main.getByRole('button', { name: '上學期' }).click();
      await main.getByRole('button', { name: /^自然/ }).first().click();
      const refHeading = main.getByRole('heading', { name: /光的折射/ }).first();
      await expect(refHeading).toBeVisible();
      const refCard = refHeading.locator('xpath=ancestor::article[1]').first();
      await refCard.getByRole('button', { name: /先學觀念|複習觀念/ }).first().click();

      const refFrame = page.frameLocator('iframe[src*="papermorph/universal/"]');
      await expect(refFrame.getByText(/折射/).first()).toBeVisible();
      await expect(refFrame.getByText(/反射角/).first()).toHaveCount(0);

      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });

  test('9. 複測與稽核回歸驗證：G1 數學每回 6 題一致、生字練字坊課次自然排序與雙人對戰離開確認', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);

    try {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await waitForHomeReady(page);
      const main = page.locator('main');

      // 1) 一上數學動態關卡顯示「每回 6 題」，進關顯示「第 1 / 6 題」
      await main.getByRole('button', { name: '一年級' }).click();
      await main.getByRole('button', { name: '上學期' }).click();
      await main.getByRole('button', { name: /^數學/ }).first().click();
      const g1MathHeading = main.getByRole('heading', { name: /10以內的數|10 以內的數/ }).first();
      await expect(g1MathHeading).toBeVisible();
      const g1MathCard = g1MathHeading.locator('xpath=ancestor::article[1]').first();
      await expect(g1MathCard.getByText('每回 6 題')).toBeVisible();
      await g1MathCard.getByRole('button', { name: /直接測驗|開始挑戰/ }).first().click();
      await expect(page.getByText(/第\s*1\s*\/\s*6\s*題/)).toBeVisible();

      // 撤退回地圖 → 工具箱 → 平板手寫國字練字坊：驗證五年級課次 [上] 全在前、[下] 全在後且依序排列
      await page.getByRole('button', { name: '撤退' }).click();
      const confirmRetreat = page.getByRole('button', { name: '確定撤退' });
      if (await confirmRetreat.isVisible().catch(() => false)) {
        await confirmRetreat.click();
      }
      await waitForHomeReady(page);
      await page.getByRole('button', { name: '工具箱' }).first().click();
      await page.getByRole('button', { name: '開始練字' }).first().click();
      await expect(page.getByText(/平板手寫國字練字坊/)).toBeVisible();
      await page.getByRole('button', { name: /5\s*年級/ }).click();
      const lessonSelect = page.getByRole('combobox', { name: '篩選課次' });
      const labels = await lessonSelect.locator('option').allTextContents();
      const bodyLabels = labels.slice(1);
      const firstS2 = bodyLabels.findIndex((l) => l.startsWith('[下]'));
      const lastS1 = bodyLabels.reduce((acc, l, idx) => (l.startsWith('[上]') ? idx : acc), -1);
      expect(firstS2).toBeGreaterThan(lastS1);
      expect(bodyLabels[0]).toMatch(/^\[上\] 第一課/);

      // 2) 工具箱 → 雙人同機對戰：進入對戰後按「離開對戰模式」出現確認框，按「繼續對戰」維持對戰
      await page.getByRole('button', { name: '返回工具箱' }).click();
      await page.getByRole('button', { name: '進入對戰' }).first().click();
      const duoDialog = page.getByRole('dialog', { name: '雙人同機對戰大廳' });
      await expect(duoDialog).toBeVisible();
      await duoDialog.getByRole('button', { name: '開始雙人對戰！' }).click();
      await expect(duoDialog.getByTestId('duo-panel-A')).toBeVisible();

      await duoDialog.getByRole('button', { name: '離開對戰模式' }).click();
      const confirmDialog = page.getByRole('alertdialog');
      await expect(confirmDialog).toBeVisible();
      await confirmDialog.getByRole('button', { name: '繼續對戰' }).click();
      await expect(confirmDialog).toBeHidden();
      await expect(duoDialog.getByTestId('duo-panel-A')).toBeVisible();

      // 確定離開可正常關閉
      await duoDialog.getByRole('button', { name: '離開對戰模式' }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: '確定離開' }).click();
      await expect(duoDialog).toBeHidden();

      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });

  test('10. v42 計算草稿板（復原／疊題／右側分割）與 44px 熱區防溢位檢查', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);
    try {
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await waitForHomeReady(page);
      const main = page.locator('main');
      await main.getByRole('button', { name: '一年級' }).click();
      await main.getByRole('button', { name: '上學期' }).click();
      await main.getByRole('button', { name: /^數學/ }).first().click();
      const g1MathHeading = main.getByRole('heading', { name: /10以內的數|10 以內的數/ }).first();
      await expect(g1MathHeading).toBeVisible();
      const g1MathCard = g1MathHeading.locator('xpath=ancestor::article[1]').first();
      await g1MathCard.getByRole('button', { name: /直接測驗|開始挑戰/ }).first().click();

      const scratchBtn = page.getByRole('button', { name: /計算草稿板/ });
      await expect(scratchBtn).toBeVisible();
      expect((await scratchBtn.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
      await scratchBtn.click();

      const undoBtn = page.getByRole('button', { name: '復原一步' });
      await expect(undoBtn).toBeVisible();
      expect((await undoBtn.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);

      // 右側分割模式（1024px 橫屏）
      await page.getByRole('button', { name: '切換為右側分割草稿區' }).click();
      await assertNoHorizontalOverflow(page, '1024x768-scratchpad-split');

      // 半透明疊題模式
      await page.getByRole('button', { name: '切換為半透明疊題計算' }).click();
      const overlay = page.getByRole('region', { name: '半透明疊題計算草稿板' });
      await expect(overlay).toBeVisible();
      const touchAction = await overlay.locator('canvas').evaluate((el) => getComputedStyle(el).touchAction);
      expect(touchAction).toBe('none');
      await overlay.getByRole('button', { name: '退出疊題模式' }).click();
      await expect(overlay).toBeHidden();

      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });

  test('11. v43-v44 動線收斂、深連結、數學新教具與家長中心跨機同步 UI 檢查', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);
    try {
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.goto('/#study-guide?grade=5&sem=1&subject=math', {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.locator('main').getByText(/重點整理/).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, '1024x768-study-guide-deeplink');

      // 考前與錯題 → 考前複習：確認 SSOT 引導提示存在且無重複「遮罩背誦」鈕
      await page.getByRole('button', { name: /考前與錯題/ }).first().click();
      await page.getByRole('button', { name: /考前複習|考前衝刺/ }).first().click();
      await expect(page.getByText(/已集中至「重點整理」分頁/)).toBeVisible();

      // 工具箱 → 數學小教具：實測三個新分頁皆可切換且零溢位
      await page.getByRole('button', { name: '工具箱' }).first().click();
      await page.getByRole('button', { name: /開啟教具|數學小教具/ }).first().click();
      await page.getByRole('button', { name: '分數視覺條' }).click();
      await expect(page.getByText(/分數通分與約分視覺條/)).toBeVisible();
      await page.getByRole('button', { name: '面積切割板' }).click();
      await expect(page.getByText(/面積切割與公式推導板/)).toBeVisible();
      await page.getByRole('button', { name: '速率數線' }).click();
      await expect(page.getByText(/時間與速率數線模擬器/)).toBeVisible();
      await page.getByRole('button', { name: '關閉數學小教具' }).click();

      // 家長與教師中心：確認跨機同步與家庭獎勵核銷入口
      await page.getByRole('button', { name: /家長與教師中心/ }).first().click();
      await expect(page.getByText(/跨裝置同步（QR Code／壓縮短碼）/)).toBeVisible();
      await expect(page.getByText(/家庭獎勵核銷/)).toBeVisible();

      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });

  test('12. v45 慶祝結算畫面不重設回第一題與背景音樂切換鈕驗證', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);
    try {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await waitForHomeReady(page);

      const bgmBtn = page.getByRole('button', { name: /開啟背景音樂|關閉背景音樂/ }).first();
      await expect(bgmBtn).toBeVisible();
      await expect(bgmBtn).toHaveAttribute('aria-pressed', 'false');
      await bgmBtn.click();
      await expect(bgmBtn).toHaveAttribute('aria-pressed', 'true');
      await bgmBtn.click();
      await expect(bgmBtn).toHaveAttribute('aria-pressed', 'false');

      // 透過 #quiz= 載入 1 題自訂關卡，驗證真實瀏覽器通關後停留於結算畫面不會重設回第 1 題
      const stage = {
        id: 'e2e-v45-summary-stage',
        subjectId: 'math',
        title: 'E2E 結算測試關',
        description: '驗證結算畫面穩定顯示',
        difficulty: 'easy',
        monsterId: 'slime',
        monsterName: '小史萊姆',
        monsterHp: 20,
        questions: [
          {
            id: 'e2e-v45-q1',
            prompt: '5 + 5 等於多少？',
            options: ['8', '9', '10', '11'],
            answerIndex: 2,
            explanation: '5 加 5 等於 10。',
          },
        ],
      };
      const encoded = Buffer.from(JSON.stringify(stage), 'utf8').toString('base64url');
      await page.goto(`/#quiz=${encoded}`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: '儲存並立即開戰' }).click();
      await expect(page.getByText('5 + 5 等於多少？')).toBeVisible();

      await page.getByRole('button', { name: /10$/ }).click();
      await page.getByRole('button', { name: /查看結算/ }).click();

      const summaryCard = page.getByTestId('battle-summary-card');
      await expect(summaryCard).toBeVisible();
      await page.waitForTimeout(600);
      await expect(summaryCard).toBeVisible();
      await expect(summaryCard.getByText(/距離 Lv\./)).toBeVisible();
      await expect(summaryCard.getByText(/作答耗時/)).toBeVisible();
      await expect(summaryCard.getByText('冒險大勝利！')).toBeVisible();
      await assertNoHorizontalOverflow(page, 'BattleSummary-1280x800');

      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });

  test('13. V59 回歸護欄：雙擊「查看結算」不跳過結算頁 + 雙人三模式連開與切科免重整', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);

    try {
      // P2-4: dblclick 查看結算 must remain on BattleSummary
      const stage = {
        id: 'e2e-v60-dblclick-stage',
        subjectId: 'math',
        title: 'E2E 雙擊結算防呆',
        description: '驗證雙擊查看結算不會跳過結算頁',
        difficulty: 'easy',
        monsterId: 'slime',
        monsterName: '小史萊姆',
        monsterHp: 20,
        questions: [
          {
            id: 'e2e-v60-q1',
            prompt: '6 + 4 等於多少？',
            options: ['8', '9', '10', '11'],
            answerIndex: 2,
            explanation: '6 加 4 等於 10。',
          },
        ],
      };
      const encoded = Buffer.from(JSON.stringify(stage), 'utf8').toString('base64url');
      await page.goto(`/#quiz=${encoded}`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: '儲存並立即開戰' }).click();
      await expect(page.getByText('6 + 4 等於多少？')).toBeVisible();

      await page.getByRole('button', { name: /10$/ }).click();
      await page.getByRole('button', { name: /查看結算/ }).dblclick();

      const summaryCard = page.getByTestId('battle-summary-card');
      await expect(summaryCard).toBeVisible();
      await page.waitForTimeout(600);
      await expect(summaryCard).toBeVisible();
      await expect(summaryCard.getByRole('button', { name: /再挑戰一次/ })).toBeEnabled();

      // P2-5: duo 3-mode sequential launch + subject switching without page reload
      await summaryCard.getByRole('button', { name: /返回主畫面|返回地圖/ }).click();
      await waitForHomeReady(page);
      await page.getByRole('button', { name: '工具箱' }).first().click();
      await page.getByRole('button', { name: '進入對戰' }).first().click();
      const dialog = page.getByRole('dialog', { name: '雙人同機對戰大廳' });
      await expect(dialog).toBeVisible();

      const playUntilEnd = async () => {
        const backToLobby = dialog.getByRole('button', { name: /回大廳換模式/ });
        for (let i = 0; i < 40; i++) {
          if (await backToLobby.isVisible()) return;
          for (const testId of ['duo-panel-A', 'duo-panel-B']) {
            const btn = dialog.getByTestId(testId).locator('button:not([disabled])').first();
            if ((await btn.count()) > 0 && (await btn.isVisible()) && (await btn.isEnabled())) {
              await btn.click({ timeout: 2000 }).catch((err: unknown) => {
                // Only ignore transition detachments when the round finishes between check and click
                const msg = err instanceof Error ? err.message : String(err);
                if (!/detached|not enabled|not visible|Timeout/i.test(msg)) throw err;
              });
            }
          }
          await page.waitForTimeout(580);
        }
        await expect(backToLobby).toBeVisible();
      };

      // Match 1: coop (社會)
      await dialog.getByRole('button', { name: /合作打魔王/ }).click();
      await dialog.getByRole('button', { name: '社會', exact: true }).click();
      await dialog.getByRole('button', { name: /開始雙人對戰/ }).click();
      await expect(dialog.getByTestId('duo-panel-A')).toBeVisible();
      await playUntilEnd();
      await dialog.getByRole('button', { name: /回大廳換模式/ }).click();

      // Match 2: versus (國語)
      await dialog.getByRole('button', { name: /公平競速賽/ }).click();
      await dialog.getByRole('button', { name: '國語', exact: true }).click();
      await dialog.getByRole('button', { name: /開始雙人對戰/ }).click();
      await expect(dialog.getByTestId('duo-panel-A')).toBeVisible();
      await playUntilEnd();
      await dialog.getByRole('button', { name: /回大廳換模式/ }).click();

      // Match 3: speed (全科綜合)
      await dialog.getByRole('button', { name: /同題即時搶答/ }).click();
      await dialog.getByRole('button', { name: '全科綜合', exact: true }).click();
      await dialog.getByRole('button', { name: /開始即時搶答賽/ }).click();
      await expect(dialog.getByTestId('speed-panel-A')).toBeVisible();

      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });

  test('14. V60 回歸護欄：從重點頁進入客語／數學挑戰後撤退須精準回到原科目原單元', async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? 'http://127.0.0.1:4173').origin;
    const tracker = attachHealthTracker(page, origin);
    try {
      await page.setViewportSize({ width: 1280, height: 800 });

      // Hakka g5 s2 u1 -> start quiz -> answer 1 -> retreat -> still hakka u1
      await page.goto('/#study-guide?grade=5&sem=2&subject=hakka&unit=115-s2-g5-hakka-u1', {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.getByText(/藝術摎文化/).first()).toBeVisible({ timeout: 10000 });
      await page.getByRole('button', { name: /開始挑戰|直接測驗/ }).first().click();
      await page.locator('section button.btn-3d').first().click({ timeout: 8000 });
      await page.getByRole('button', { name: '撤退' }).click();
      const confirmBtn = page.getByRole('button', { name: '確定撤退' });
      await expect(confirmBtn).toBeVisible({ timeout: 5000 });
      await confirmBtn.click();

      await expect(page).toHaveURL(/subject=hakka/);
      await expect(page).toHaveURL(/unit=115-s2-g5-hakka-u1/);
      await expect(page.getByText(/藝術摎文化/).first()).toBeVisible({ timeout: 10000 });

      // Math g6 s1 u1 -> start quiz -> answer 1 -> retreat -> still math u1
      await page.goto('/#study-guide?grade=6&sem=1&subject=math&unit=115-s1-g6-math-u1', {
        waitUntil: 'domcontentloaded',
      });
      await expect(page).toHaveURL(/subject=math/);
      await expect(page.getByText(/最大公因數與最小公倍數/).first()).toBeVisible({ timeout: 10000 });
      const mathStart = page.getByRole('button', { name: /開始挑戰|直接測驗/ }).first();
      await expect(mathStart).toBeVisible({ timeout: 10000 });
      await mathStart.click();
      await page.locator('section button.btn-3d').first().click({ timeout: 8000 });
      await page.getByRole('button', { name: '撤退' }).click();
      const confirmBtn2 = page.getByRole('button', { name: '確定撤退' });
      await expect(confirmBtn2).toBeVisible({ timeout: 5000 });
      await confirmBtn2.click();

      await expect(page).toHaveURL(/subject=math/);
      await expect(page).toHaveURL(/unit=115-s1-g6-math-u1/);
      await expect(page.getByText(/最大公因數與最小公倍數/).first()).toBeVisible({ timeout: 10000 });

      expect(tracker.errors, `Runtime/network errors detected:\n${tracker.errors.join('\n')}`).toEqual([]);
    } finally {
      tracker.dispose();
    }
  });
});

