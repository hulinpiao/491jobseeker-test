import { test, expect } from '@playwright/test';

/**
 * E2E Tests for Job List Redesign (EPIC-002)
 *
 * These tests validate the new job list flow including:
 * - Job list page loading
 * - Filter to URL synchronization
 * - Job card navigation to detail page
 * - Detail page loading correct job
 * - Back button preserving filters
 * - Mobile filter toggle functionality
 */

test.describe('Job List Redesign', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('job list page loads', async ({ page }) => {
    // Check page title
    await expect(page.locator('h1')).toContainText('491 JobSeeker');

    // Check search input is visible
    await expect(page.locator('[data-testid="search-input"]')).toBeVisible();

    // Check job list container is visible
    await expect(page.locator('[data-testid="job-list"]')).toBeVisible({ timeout: 10000 });
  });

  test('filter updates URL', async ({ page }) => {
    // Fill search input
    await page.fill('[data-testid="search-input"]', 'frontend');

    // Wait for URL update
    await page.waitForURL(/keyword=frontend/, { timeout: 5000 });

    // Verify URL contains keyword parameter
    expect(page.url()).toContain('keyword=frontend');
  });

  test('clicking job navigates to detail', async ({ page }) => {
    // Wait for job list to load
    await expect(page.locator('[data-testid="job-list"]')).toBeVisible({ timeout: 10000 });

    // Click first job card
    await page.locator('[data-testid="job-card"]').first().click();

    // Verify navigation to job detail page
    await page.waitForURL(/\/jobs\/[a-f0-9]+$/, { timeout: 5000 });
    expect(page.url()).toMatch(/\/jobs\/[a-f0-9]+$/);
  });

  test('detail page loads correct job', async ({ page }) => {
    // Wait for job list to load
    await expect(page.locator('[data-testid="job-list"]')).toBeVisible({ timeout: 10000 });

    // Get the first job card's job-id attribute
    const firstJobCard = page.locator('[data-testid="job-card"]').first();
    const jobId = await firstJobCard.getAttribute('data-job-id');

    expect(jobId).toBeTruthy();

    // Navigate to detail page directly
    await page.goto(`/jobs/${jobId}`);

    // Check job detail is visible
    await expect(page.locator('[data-testid="job-detail"]')).toBeVisible({ timeout: 10000 });

    // Verify job title is displayed
    const jobTitle = page.locator('[data-testid="job-detail"] h1');
    await expect(jobTitle).toBeVisible();
  });

  test('back button preserves filters', async ({ page }) => {
    // Set filter by filling search input
    await page.fill('[data-testid="search-input"]', 'engineer');

    // Wait for URL update
    await page.waitForURL(/keyword=engineer/, { timeout: 5000 });

    // Verify filter in URL
    expect(page.url()).toContain('keyword=engineer');

    // Navigate to detail page
    await page.locator('[data-testid="job-card"]').first().click();
    await page.waitForURL(/\/jobs\/[a-f0-9]+$/, { timeout: 5000 });

    // Click back button (now uses navigate(-1))
    await page.click('[data-testid="back-button"]');

    // Verify back on list page with filter preserved
    await page.waitForURL(/keyword=engineer/, { timeout: 5000 });
    expect(page.url()).toContain('keyword=engineer');
    await expect(page.locator('[data-testid="job-list"]')).toBeVisible();
  });

  test('mobile filter toggle', async ({ page }) => {
    // Set mobile viewport BEFORE navigating to the page
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    const filterPanel = page.locator('[data-testid="filter-panel"]');
    const filterToggle = page.locator('[data-testid="filter-toggle"]');

    // Wait for job list to load
    await expect(page.locator('[data-testid="job-list"]')).toBeVisible({ timeout: 10000 });

    // Filter panel should be hidden by default on mobile
    await expect(filterPanel).not.toBeVisible();

    // Filter toggle button should be visible on mobile
    await expect(filterToggle).toBeVisible();

    // Click toggle to show filter panel
    await filterToggle.click();

    // Filter panel should now be visible
    await expect(filterPanel).toBeVisible();

    // Click toggle again to hide
    await filterToggle.click();

    // Filter panel should be hidden again
    await expect(filterPanel).not.toBeVisible();
  });

  test('location filter updates URL', async ({ page }) => {
    // Wait for job list to load
    await expect(page.locator('[data-testid="job-list"]')).toBeVisible({ timeout: 10000 });

    // Check if filter panel is visible (on desktop) or toggle it (on mobile)
    const filterPanel = page.locator('[data-testid="filter-panel"]');
    const isVisible = await filterPanel.isVisible().catch(() => false);

    if (!isVisible) {
      // On mobile, click toggle to show filters
      await page.click('[data-testid="filter-toggle"]');
      await expect(filterPanel).toBeVisible();
    }

    // Fill location input
    await page.fill('#location', 'Sydney');

    // Wait for URL update
    await page.waitForTimeout(500);

    // Verify URL contains location parameter
    expect(page.url()).toContain('location=Sydney');
  });

  test('employment type filter updates URL', async ({ page }) => {
    // Wait for job list to load
    await expect(page.locator('[data-testid="job-list"]')).toBeVisible({ timeout: 10000 });

    // Check if filter panel is visible
    const filterPanel = page.locator('[data-testid="filter-panel"]');
    const isVisible = await filterPanel.isVisible().catch(() => false);

    if (!isVisible) {
      // On mobile, click toggle to show filters
      await page.click('[data-testid="filter-toggle"]');
      await expect(filterPanel).toBeVisible();
    }

    // Select employment type
    await page.selectOption('#employmentType', 'full_time');

    // Wait for URL update
    await page.waitForTimeout(500);

    // Verify URL contains employmentType parameter
    expect(page.url()).toContain('employmentType=full_time');
  });

  test('clear filters removes URL parameters', async ({ page }) => {
    // Set some filters first
    await page.fill('[data-testid="search-input"]', 'engineer');
    await page.waitForURL(/keyword=engineer/, { timeout: 5000 });

    // Check if filter panel is visible
    const filterPanel = page.locator('[data-testid="filter-panel"]');
    const isVisible = await filterPanel.isVisible().catch(() => false);

    if (!isVisible) {
      await page.click('[data-testid="filter-toggle"]');
      await expect(filterPanel).toBeVisible();
    }

    // Click clear filters button
    const clearButton = page.locator('button:has-text("清除")');
    if (await clearButton.isVisible()) {
      await clearButton.click();
      await page.waitForTimeout(500);

      // Verify keyword parameter is removed
      expect(page.url()).not.toContain('keyword=');
    }
  });

  test('job list shows correct count', async ({ page }) => {
    // Wait for job list to load
    await expect(page.locator('[data-testid="job-list"]')).toBeVisible({ timeout: 10000 });

    // Get the job count text
    const countText = await page.locator('[data-testid="job-list"]').textContent();
    expect(countText).toMatch(/\d+\s+jobs?\s+found/);
  });

  test('pagination changes URL page parameter', async ({ page }) => {
    // Wait for job list to load
    await expect(page.locator('[data-testid="job-list"]')).toBeVisible({ timeout: 10000 });

    // Look for next page button or pagination
    const nextPageButton = page.locator('button:has-text("下一页"), button:has-text(">")');

    const count = await nextPageButton.count();

    if (count > 0) {
      // Click next page if available
      await nextPageButton.first().click();
      await page.waitForTimeout(500);

      // Verify URL contains page parameter
      expect(page.url()).toContain('page=');
    }
  });

  test('desktop shows filter panel by default', async ({ page }) => {
    // Set desktop viewport
    await page.setViewportSize({ width: 1920, height: 1080 });

    // Filter panel should be visible on desktop
    await expect(page.locator('[data-testid="filter-panel"]')).toBeVisible({ timeout: 10000 });

    // Filter toggle should not be visible on desktop
    await expect(page.locator('[data-testid="filter-toggle"]')).not.toBeVisible();
  });

  test('mobile hides filter panel by default', async ({ page }) => {
    // Set mobile viewport BEFORE navigating to the page
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    // Wait for job list to load
    await expect(page.locator('[data-testid="job-list"]')).toBeVisible({ timeout: 10000 });

    // Filter panel should be hidden by default on mobile
    await expect(page.locator('[data-testid="filter-panel"]')).not.toBeVisible();

    // Filter toggle should be visible on mobile
    await expect(page.locator('[data-testid="filter-toggle"]')).toBeVisible();
  });
});
