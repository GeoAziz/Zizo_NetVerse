// Playwright E2E Tests for 3D Visualization WebSocket Performance
// Run with: npx playwright test tests/e2e/websocket-3d-performance.spec.ts

import { expect, test, type BrowserContext, type CDPSession, type Page } from '@playwright/test';
import { authenticateIfRequired } from './helpers/auth';

test.describe('3D Visualization WebSocket Performance', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/network-visualization');
    await authenticateIfRequired(page);
    if (new URL(page.url()).pathname !== '/network-visualization') {
      await page.goto('/network-visualization');
    }
    await page.waitForLoadState('networkidle');
  });

  test('should handle concurrent WebSocket connections (10 active)', async ({ page, context }: { page: Page; context: BrowserContext }) => {
    test.setTimeout(60000);
    const connectionTimings: number[] = [];
    const messageTimings: number[] = [];
    const sessions: CDPSession[] = [];

    const observeConnections = async (observedPage: Page) => {
      const session = await context.newCDPSession(observedPage);
      const handshakeTimes = new Map<string, number>();
      sessions.push(session);
      await session.send('Network.enable');

      const socketStarts = new Map<string, number>();
      session.on('Network.webSocketWillSendHandshakeRequest', ({ requestId, timestamp }) => {
        socketStarts.set(requestId, timestamp);
      });
      session.on('Network.webSocketHandshakeResponseReceived', ({ requestId, timestamp }) => {
        const startedAt = socketStarts.get(requestId);
        if (startedAt !== undefined) {
          connectionTimings.push((timestamp - startedAt) * 1000);
          handshakeTimes.set(requestId, timestamp);
        }
      });
      session.on('Network.webSocketFrameReceived', ({ requestId, timestamp }) => {
        const connectedAt = handshakeTimes.get(requestId);
        if (connectedAt !== undefined) {
          messageTimings.push((timestamp - connectedAt) * 1000);
        }
      });
    };

    await observeConnections(page);
    await page.reload();

    const pages = [page];
    for (let i = 1; i < 10; i++) {
      const newPage = await context.newPage();
      pages.push(newPage);
      await observeConnections(newPage);
      await newPage.goto('/network-visualization');
      await newPage.waitForLoadState('networkidle');
    }

    await page.waitForTimeout(30000);

    expect(connectionTimings.length).toBeGreaterThanOrEqual(10);
    const avgConnectionTime = connectionTimings.reduce((a, b) => a + b, 0) / connectionTimings.length;
    const avgMessageTime = messageTimings.reduce((a, b) => a + b, 0) / messageTimings.length || 0;

    expect(avgConnectionTime).toBeLessThan(500);
    if (messageTimings.length > 0) {
      expect(avgMessageTime).toBeLessThan(100);
    }

    await Promise.all(sessions.map((session) => session.detach()));
    await Promise.all(pages.slice(1).map((openPage) => openPage.close()));
  });

  test('should sustain at least 55 FPS while rendering the 3D scene', async ({ page }) => {
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 });

    const fps = await page.evaluate(async () => {
      const startedAt = performance.now();
      let frames = 0;
      await new Promise<void>((resolve) => {
        const measureFrame = () => {
          frames += 1;
          if (performance.now() - startedAt >= 3000) {
            resolve();
          } else {
            requestAnimationFrame(measureFrame);
          }
        };
        requestAnimationFrame(measureFrame);
      });
      return (frames * 1000) / (performance.now() - startedAt);
    });

    expect(fps).toBeGreaterThanOrEqual(55);

    const metrics = await page.evaluate(() => {
      const perf = performance as Performance & {
        memory?: {
          usedJSHeapSize: number;
          jsHeapSizeLimit: number;
        };
      };

      if (perf.memory) {
        return {
          usedJSHeapSize: perf.memory.usedJSHeapSize,
          jsHeapSizeLimit: perf.memory.jsHeapSizeLimit,
        };
      }
      return null;
    });

    if (metrics) {
      const heapUsagePercent = (metrics.usedJSHeapSize / metrics.jsHeapSizeLimit) * 100;
      expect(heapUsagePercent).toBeLessThan(80);
    }
  });

  test('should handle device node interactions smoothly', async ({ page }) => {
    const interactionTimings: number[] = [];

    for (let i = 0; i < 100; i++) {
      const startTime = Date.now();
      await page.evaluate(() => {
        const randomX = Math.random() * window.innerWidth;
        const randomY = Math.random() * window.innerHeight;
        document.querySelector('canvas')?.dispatchEvent(new MouseEvent('click', {
          clientX: randomX,
          clientY: randomY,
          bubbles: true,
        }));
      });

      await page.waitForTimeout(50);
      const interactionTime = Date.now() - startTime;
      interactionTimings.push(interactionTime);

      const hasPopover = await page.locator('[role="dialog"], [role="tooltip"]').isVisible().catch(() => false);
      if (hasPopover) {
        expect(interactionTime).toBeLessThan(200);
      }
    }

    const avgInteractionTime = interactionTimings.reduce((a, b) => a + b, 0) / interactionTimings.length;
    expect(avgInteractionTime).toBeLessThan(150);
  });

  test('should not leak memory during extended use', async ({ page }) => {
    const memorySnapshots: number[] = [];

    for (let i = 0; i < 10; i++) {
      const memory = await page.evaluate(() => {
        const perf = performance as Performance & { memory?: { usedJSHeapSize: number } };
        return perf.memory?.usedJSHeapSize ?? 0;
      });
      memorySnapshots.push(memory);

      await page.evaluate(() => {
        ['mousemove', 'wheel', 'mousedown', 'mouseup'].forEach((eventType) => {
          document.querySelector('canvas')?.dispatchEvent(new Event(eventType, { bubbles: true }));
        });
      });
      await page.waitForTimeout(1000);
    }

    const initialMemory = memorySnapshots[0];
    const finalMemory = memorySnapshots[memorySnapshots.length - 1];
    const memoryGrowthPercent = ((finalMemory - initialMemory) / initialMemory) * 100;
    expect(memoryGrowthPercent).toBeLessThan(50);
  });

  test('should optimize rendering with visible updates only', async ({ page }) => {
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 });
    await page.evaluate(() => {
      const globalWindow = window as typeof window & { __webglDrawCalls: number };
      globalWindow.__webglDrawCalls = 0;

      const instrumentDrawCall = (prototype: object, method: string) => {
        const original = Reflect.get(prototype, method);
        if (typeof original !== 'function') return;

        Object.defineProperty(prototype, method, {
          configurable: true,
          value: function (this: WebGLRenderingContext, ...args: number[]) {
            globalWindow.__webglDrawCalls += 1;
            return Reflect.apply(original, this, args);
          },
        });
      };

      instrumentDrawCall(WebGLRenderingContext.prototype, 'drawArrays');
      instrumentDrawCall(WebGLRenderingContext.prototype, 'drawElements');
      instrumentDrawCall(WebGL2RenderingContext.prototype, 'drawArraysInstanced');
      instrumentDrawCall(WebGL2RenderingContext.prototype, 'drawElementsInstanced');
    });

    const drawCalls = () =>
      page.evaluate(() => (window as typeof window & { __webglDrawCalls: number }).__webglDrawCalls);

    await page.waitForTimeout(1000);
    const visibleDrawCalls = await drawCalls();
    expect(visibleDrawCalls).toBeGreaterThan(0);

    await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      if (canvas) canvas.style.display = 'none';
    });
    await page.waitForTimeout(500);

    const hiddenDrawCalls = await drawCalls();
    await page.waitForTimeout(1500);
    expect(await drawCalls()).toBe(hiddenDrawCalls);

    await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      if (canvas) canvas.style.display = 'block';
    });
    await expect.poll(drawCalls).toBeGreaterThan(hiddenDrawCalls);
  });

  test('should handle network lag gracefully', async ({ page, context }: { page: Page; context: BrowserContext }) => {
    const cdpSession = await context.newCDPSession(page);
    await cdpSession.send('Network.emulateNetworkConditions', {
      offline: false,
      downloadThroughput: 100 * 1024 / 8,
      uploadThroughput: 50 * 1024 / 8,
      latency: 500,
    });

    const startTime = Date.now();
    for (let i = 0; i < 50; i++) {
      await page.evaluate(() => {
        document.querySelector('canvas')?.dispatchEvent(new WheelEvent('wheel', {
          deltaY: Math.random() * 100 - 50,
          bubbles: true,
        }));
      });
      await page.waitForTimeout(100);
    }

    expect(Date.now() - startTime).toBeLessThan(30000);
    const errors = await page.evaluate(() => {
      return (window as typeof window & { __errors?: unknown[] }).__errors ?? [];
    }).catch(() => []);
    expect(errors.length).toBe(0);
    await cdpSession.detach();
  });
});
