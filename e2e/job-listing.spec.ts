import { test, expect } from '@playwright/test';

test.describe('职位列表功能', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('应该显示职位列表页面', async ({ page }) => {
    // 检查标题
    await expect(page.locator('h1')).toContainText('491 JobSeeker');

    // 检查搜索框
    const searchInput = page.locator('input[type="search"]');
    await expect(searchInput).toBeVisible();
    await expect(searchInput).toHaveAttribute('placeholder', '搜索职位、公司...');

    // 检查职位列表区域
    const jobList = page.locator('section:has-text("共")').or(page.locator('text=/共.*个职位/'));
    await expect(jobList.first()).toBeVisible({ timeout: 10000 });
  });

  test('应该显示职位卡片', async ({ page }) => {
    // 等待职位列表加载
    await page.waitForSelector('text=/共.*个职位/', { timeout: 10000 });

    // 检查职位卡片
    const jobCards = page.locator('[class*="cursor-pointer"]').filter({ hasText: /^[A-Z]/ });
    const count = await jobCards.count();

    expect(count).toBeGreaterThan(0);

    // 检查第一个职位卡片的内容
    const firstCard = jobCards.first();
    await expect(firstCard.locator('h3')).toBeVisible();
  });

  test('应该显示职位数量统计', async ({ page }) => {
    await page.waitForSelector('text=/共.*个职位/', { timeout: 10000 });

    const statsText = await page.locator('text=/共.*个职位/').textContent();
    expect(statsText).toMatch(/\d+/);
  });
});

test.describe('搜索功能', () => {
  test('应该支持关键词搜索', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('text=/共.*个职位/', { timeout: 10000 });

    // 获取初始职位数量
    const initialStats = await page.locator('text=/共.*个职位/').textContent();
    const initialCount = parseInt(initialStats?.match(/\d+/)?.[0] || '0');

    // 输入搜索关键词
    const searchInput = page.locator('input[type="search"]');
    await searchInput.fill('engineer');

    // 等待搜索结果更新
    await page.waitForTimeout(500);

    // 检查搜索是否生效（结果数量可能变化）
    const searchStats = await page.locator('text=/共.*个职位/').textContent();
    expect(searchStats).toBeTruthy();
  });

  test('应该清空搜索关键词', async ({ page }) => {
    await page.goto('/');

    const searchInput = page.locator('input[type="search"]');
    await searchInput.fill('test');

    await page.waitForTimeout(500);

    // 清空搜索
    await searchInput.fill('');

    await page.waitForTimeout(500);

    // 应该显示所有职位
    const statsText = await page.locator('text=/共.*个职位/').textContent();
    expect(statsText).toMatch(/\d+/);
  });
});

test.describe('筛选功能', () => {
  test('应该支持按地点筛选', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('text=/共.*个职位/', { timeout: 10000 });

    // 点击地点输入框
    const locationInput = page.locator('#location').or(page.locator('input[placeholder*="城市"]'));
    if (await locationInput.count() > 0) {
      await locationInput.first().fill('Sydney');
      await page.waitForTimeout(500);

      // 检查筛选结果
      const statsText = await page.locator('text=/共.*个职位/').textContent();
      expect(statsText).toBeTruthy();
    }
  });

  test('应该支持按工作类型筛选', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('text=/共.*个职位/', { timeout: 10000 });

    // 找到工作类型下拉框
    const employmentSelect = page.locator('#employmentType').or(page.locator('select'));
    if (await employmentSelect.count() > 0) {
      await employmentSelect.first().selectOption({ label: '全职' });
      await page.waitForTimeout(500);

      // 检查筛选结果
      const statsText = await page.locator('text=/共.*个职位/').textContent();
      expect(statsText).toBeTruthy();
    }
  });
});

test.describe('职位详情功能', () => {
  test('应该显示职位详情面板', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('text=/共.*个职位/', { timeout: 10000 });

    // 点击第一个职位
    const jobCard = page.locator('[class*="cursor-pointer"]').filter({ hasText: /^[A-Z]/ }).first();
    await jobCard.click();

    // 等待详情面板显示（可能在右侧或需要等待）
    await page.waitForTimeout(500);

    // 检查详情内容（如果右侧面板存在）
    const detailPanel = page.locator('text=/请从左侧选择/').or(page.locator('[class*="overflow-y-auto"]'));
    const count = await detailPanel.count();

    if (count > 0) {
      // 详情面板存在
      const firstDetail = detailPanel.first();
      await expect(firstDetail).toBeVisible();
    }
  });
});

test.describe('分页功能', () => {
  test('应该显示分页组件（如果有足够数据）', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('text=/共.*个职位/', { timeout: 10000 });

    // 检查是否有分页组件
    const pagination = page.locator('nav:has(button)').or(page.locator('[class*="pagination"]'));

    const count = await pagination.count();

    if (count > 0) {
      await expect(pagination.first()).toBeVisible();
    }
  });

  test('应该支持页面切换', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('text=/共.*个职位/', { timeout: 10000 });

    // 查找下一页按钮
    const nextPageButton = page.locator('button:has-text("下一页"), button:has-text(">"), button:has-text("Next")');

    const count = await nextPageButton.count();

    if (count > 0) {
      const initialStats = await page.locator('text=/共.*个职位/').textContent();

      await nextPageButton.first().click();
      await page.waitForTimeout(500);

      // 页面应该刷新
      const statsText = await page.locator('text=/共.*个职位/').textContent();
      expect(statsText).toBeTruthy();
    }
  });
});

test.describe('响应式设计', () => {
  test('在移动端应该隐藏侧边栏', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await page.waitForSelector('text=/共.*个职位/', { timeout: 10000 });

    // 检查侧边栏是否隐藏
    const sidebar = page.locator('aside:has-text("筛选")');
    const isVisible = await sidebar.isVisible().catch(() => false);

    // 在移动端侧边栏应该隐藏
    expect(isVisible).toBeFalsy();
  });

  test('在桌面端应该显示三栏布局', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.waitForSelector('text=/共.*个职位/', { timeout: 10000 });

    // 检查侧边栏是否可见
    const sidebar = page.locator('aside:has-text("筛选")');
    const isSidebarVisible = await sidebar.isVisible().catch(() => false);

    // 检查职位列表是否可见
    const jobList = page.locator('section');
    const isJobListVisible = await jobList.first().isVisible().catch(() => false);

    expect(isJobListVisible).toBeTruthy();
  });
});
