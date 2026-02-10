/**
 * API Mocks for Authentication Tests
 * Single Responsibility: Mock authentication API responses for E2E tests
 */

import { Page } from '@playwright/test';

export interface MockUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  visaType?: string;
  visaExpiry?: string;
  linkedInUrl?: string;
  location?: string;
  createdAt: string;
}

export interface AuthResponse {
  user: MockUser;
  token: string;
}

// Test user data
export const TEST_USER = {
  email: 'test@example.com',
  password: 'password123',
  firstName: 'John',
  lastName: 'Doe',
  visaType: '491',
  visaExpiry: '2025-12-31',
  linkedInUrl: 'https://linkedin.com/in/johndoe',
  location: 'Sydney, NSW',
} as const;

// Mock response data
export const MOCK_AUTH_RESPONSE: AuthResponse = {
  user: {
    id: 'user-123',
    email: TEST_USER.email,
    firstName: TEST_USER.firstName,
    lastName: TEST_USER.lastName,
    fullName: `${TEST_USER.firstName} ${TEST_USER.lastName}`,
    visaType: TEST_USER.visaType,
    visaExpiry: TEST_USER.visaExpiry,
    linkedInUrl: TEST_USER.linkedInUrl,
    location: TEST_USER.location,
    createdAt: new Date().toISOString(),
  },
  token: 'mock-jwt-token-1234567890',
};

export const MOCK_REGISTER_RESPONSE: AuthResponse = {
  user: {
    id: 'user-new-123',
    email: TEST_USER.email,
    firstName: '',
    lastName: '',
    createdAt: new Date().toISOString(),
  },
  token: 'mock-jwt-token-new-123',
};

export const MOCK_UPDATED_USER: MockUser = {
  ...MOCK_AUTH_RESPONSE.user,
  firstName: 'Jane',
  lastName: 'Smith',
  fullName: 'Jane Smith',
};

/**
 * Setup authentication API route mocks
 */
export async function setupAuthMocks(page: Page) {
  // Mock login endpoint
  await page.route('**/api/auth/login', async (route) => {
    const request = route.request();
    const body = request.postDataJSON() as any;

    // Check for valid credentials
    if (body.email === TEST_USER.email && body.password === TEST_USER.password) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_AUTH_RESPONSE),
      });
    } else {
      // Invalid credentials - return error message directly (not JSON)
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Invalid email or password' }),
      });
    }
  });

  // Mock register endpoint
  await page.route('**/api/auth/register', async (route) => {
    const request = route.request();
    const body = request.postDataJSON();

    // Store email for verification step
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...MOCK_REGISTER_RESPONSE,
        user: { ...MOCK_REGISTER_RESPONSE.user, email: body.email },
      }),
    });
  });

  // Mock verify-email endpoint
  await page.route('**/api/auth/verify-email', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_AUTH_RESPONSE),
    });
  });

  // Mock get current user endpoint
  await page.route('**/api/auth/me', async (route) => {
    const token = route.request().headers()['authorization'];

    if (token) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_AUTH_RESPONSE.user),
      });
    } else {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Unauthorized' }),
      });
    }
  });

  // Mock logout endpoint
  await page.route('**/api/auth/logout', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Logged out successfully' }),
    });
  });

  // Mock update profile endpoint
  await page.route('**/api/users/profile', async (route) => {
    const request = route.request();
    const body = request.postDataJSON();

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...MOCK_AUTH_RESPONSE.user,
        ...body,
      }),
    });
  });
}

/**
 * Login as test user by setting localStorage directly
 */
export async function loginAsTestUser(page: Page, user: MockUser = MOCK_AUTH_RESPONSE.user) {
  await page.goto('/');
  await page.evaluate(
    ({ user, token }) => {
      localStorage.setItem('auth_token', token);
      // Store user data in react-query cache
      // React Query v5 uses a different cache structure
      const cacheKey = '["auth"]';
      const buster = Math.random();
      const cacheData = {
        state: {
          data: user,
          dataUpdateCount: 1,
          dataUpdatedAt: Date.now(),
        },
        buster: buster,
      };
      sessionStorage.setItem(`react-query${cacheKey}`, JSON.stringify(cacheData));
    },
    { user, token: MOCK_AUTH_RESPONSE.token }
  );
}

/**
 * Clear auth state
 */
export async function clearAuthState(page: Page) {
  // Clear all cookies and storage
  await page.context().clearCookies();
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    // Also clear any indexedDB or other storage
    if (window.indexedDB) {
      // Can't directly clear indexedDB here, but localStorage/sessionStorage are the main ones
    }
  });
}

/**
 * Get current user from localStorage
 */
export async function getCurrentUserFromStorage(page: Page): Promise<MockUser | null> {
  return await page.evaluate(() => {
    const token = localStorage.getItem('auth_token');
    return token ? { token } as any : null;
  });
}
