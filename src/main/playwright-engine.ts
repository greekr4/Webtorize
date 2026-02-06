import { chromium, type Browser, type BrowserContext, type Page } from 'playwright-chromium';
import { BrowserWindow } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import type { FlowStep, ActionType } from '../renderer/types';

export class PlaywrightEngine {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private isRecording = false;
  private isPlaying = false;
  private isPaused = false;
  private mainWindow: BrowserWindow | null = null;

  setMainWindow(win: BrowserWindow) {
    this.mainWindow = win;
  }

  private sendToRenderer(channel: string, data: unknown) {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send(channel, data);
    }
  }

  async startRecording(url: string): Promise<void> {
    if (this.isRecording) return;

    this.browser = await chromium.launch({
      headless: false,
      args: ['--start-maximized'],
    });

    this.context = await this.browser.newContext({
      viewport: null,
    });

    this.page = await this.context.newPage();
    this.isRecording = true;

    // Navigate to URL
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    this.sendToRenderer('recorder:step', this.createStep('navigate', { url }));

    // Listen for page events
    this.attachRecordingListeners();
  }

  private attachRecordingListeners() {
    if (!this.page) return;

    // Track clicks via CDP
    const cdpSession = this.page.context();

    this.page.on('close', () => {
      if (this.isRecording) {
        this.stopRecording();
      }
    });

    // Use page.exposeFunction to capture events from the page
    this.page.exposeFunction('__webtorize_capture__', (eventData: string) => {
      if (!this.isRecording) return;
      try {
        const data = JSON.parse(eventData);
        const step = this.createStep(data.type as ActionType, data);
        this.sendToRenderer('recorder:step', step);
      } catch {
        // ignore parse errors
      }
    });

    // Inject recording script into every frame
    this.page.evaluate(() => {
      const getSelector = (el: Element): string => {
        // Try data-testid first
        const testId = el.getAttribute('data-testid');
        if (testId) return `[data-testid="${testId}"]`;

        // Try id
        if (el.id) return `#${el.id}`;

        // Try unique class combination
        if (el.className && typeof el.className === 'string') {
          const classes = el.className.trim().split(/\s+/).slice(0, 3).join('.');
          if (classes) {
            const selector = `${el.tagName.toLowerCase()}.${classes}`;
            if (document.querySelectorAll(selector).length === 1) return selector;
          }
        }

        // Try text content for buttons/links
        if (['BUTTON', 'A'].includes(el.tagName)) {
          const text = el.textContent?.trim().slice(0, 30);
          if (text) return `${el.tagName.toLowerCase()}:has-text("${text}")`;
        }

        // Fallback: build path
        const parts: string[] = [];
        let current: Element | null = el;
        while (current && current !== document.body) {
          let selector = current.tagName.toLowerCase();
          const parent = current.parentElement;
          if (parent) {
            const siblings = Array.from(parent.children).filter(
              (c) => c.tagName === current!.tagName,
            );
            if (siblings.length > 1) {
              const index = siblings.indexOf(current) + 1;
              selector += `:nth-child(${index})`;
            }
          }
          parts.unshift(selector);
          current = parent;
        }
        return parts.join(' > ');
      };

      // Click handler
      document.addEventListener(
        'click',
        (e) => {
          const target = e.target as Element;
          const selector = getSelector(target);
          const description = `클릭: ${target.textContent?.trim().slice(0, 40) || selector}`;
          (window as any).__webtorize_capture__(
            JSON.stringify({ type: 'click', selector, description }),
          );
        },
        true,
      );

      // Input handler (debounced)
      let inputTimer: ReturnType<typeof setTimeout>;
      document.addEventListener(
        'input',
        (e) => {
          clearTimeout(inputTimer);
          const target = e.target as HTMLInputElement;
          inputTimer = setTimeout(() => {
            const selector = getSelector(target);
            const description = `입력: "${target.value.slice(0, 20)}" → ${selector}`;
            (window as any).__webtorize_capture__(
              JSON.stringify({ type: 'fill', selector, value: target.value, description }),
            );
          }, 500);
        },
        true,
      );

      // Select handler
      document.addEventListener(
        'change',
        (e) => {
          const target = e.target as HTMLSelectElement;
          if (target.tagName === 'SELECT') {
            const selector = getSelector(target);
            const description = `선택: "${target.value}" → ${selector}`;
            (window as any).__webtorize_capture__(
              JSON.stringify({ type: 'select', selector, value: target.value, description }),
            );
          }
          if (target instanceof HTMLInputElement && target.type === 'checkbox') {
            const selector = getSelector(target);
            const type = target.checked ? 'check' : 'uncheck';
            const description = `${target.checked ? '체크' : '체크 해제'}: ${selector}`;
            (window as any).__webtorize_capture__(
              JSON.stringify({ type, selector, description }),
            );
          }
        },
        true,
      );

      // Keyboard handler for special keys
      document.addEventListener(
        'keydown',
        (e) => {
          if (['Enter', 'Tab', 'Escape'].includes(e.key)) {
            const target = e.target as Element;
            const selector = getSelector(target);
            const description = `키 입력: ${e.key}`;
            (window as any).__webtorize_capture__(
              JSON.stringify({ type: 'press', selector, key: e.key, description }),
            );
          }
        },
        true,
      );
    });

    // Track navigation
    this.page.on('framenavigated', (frame) => {
      if (frame === this.page?.mainFrame()) {
        const url = frame.url();
        if (url && url !== 'about:blank') {
          this.sendToRenderer('recorder:step', this.createStep('navigate', {
            url,
            description: `이동: ${url}`,
          }));
        }
      }
    });
  }

  async stopRecording(): Promise<void> {
    this.isRecording = false;
    if (this.browser) {
      await this.browser.close().catch(() => {});
      this.browser = null;
      this.context = null;
      this.page = null;
    }
  }

  async startPlayback(steps: FlowStep[]): Promise<void> {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.isPaused = false;

    this.browser = await chromium.launch({
      headless: false,
      args: ['--start-maximized'],
    });

    this.context = await this.browser.newContext({ viewport: null });
    this.page = await this.context.newPage();

    for (let i = 0; i < steps.length; i++) {
      if (!this.isPlaying) break;

      // Wait while paused
      while (this.isPaused && this.isPlaying) {
        await new Promise((r) => setTimeout(r, 200));
      }
      if (!this.isPlaying) break;

      const step = steps[i];
      this.sendToRenderer('playback:progress', {
        currentStepIndex: i,
        totalSteps: steps.length,
        status: 'running',
      });

      try {
        await this.executeStep(step);
        // Small delay between steps for stability
        await new Promise((r) => setTimeout(r, 300));
      } catch (err) {
        this.sendToRenderer('playback:progress', {
          currentStepIndex: i,
          totalSteps: steps.length,
          status: 'error',
          error: err instanceof Error ? err.message : String(err),
        });
        break;
      }
    }

    this.sendToRenderer('playback:progress', {
      currentStepIndex: steps.length,
      totalSteps: steps.length,
      status: 'completed',
    });

    this.isPlaying = false;
    await this.browser?.close().catch(() => {});
    this.browser = null;
    this.context = null;
    this.page = null;
  }

  private async executeStep(step: FlowStep): Promise<void> {
    if (!this.page) throw new Error('Page not available');

    switch (step.type) {
      case 'navigate':
        if (step.url) {
          await this.page.goto(step.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
        }
        break;
      case 'click':
        if (step.selector) {
          await this.page.click(step.selector, { timeout: 10000 });
        }
        break;
      case 'fill':
        if (step.selector && step.value !== undefined) {
          await this.page.fill(step.selector, step.value, { timeout: 10000 });
        }
        break;
      case 'select':
        if (step.selector && step.value) {
          await this.page.selectOption(step.selector, step.value, { timeout: 10000 });
        }
        break;
      case 'check':
        if (step.selector) {
          await this.page.check(step.selector, { timeout: 10000 });
        }
        break;
      case 'uncheck':
        if (step.selector) {
          await this.page.uncheck(step.selector, { timeout: 10000 });
        }
        break;
      case 'press':
        if (step.selector && step.key) {
          await this.page.press(step.selector, step.key, { timeout: 10000 });
        }
        break;
      case 'screenshot':
        await this.page.screenshot({ path: step.screenshotPath || 'screenshot.png' });
        break;
      case 'wait':
        await new Promise((r) => setTimeout(r, parseInt(step.value || '1000', 10)));
        break;
      case 'scroll':
        await this.page.evaluate(() => window.scrollBy(0, 300));
        break;
    }
  }

  stopPlayback(): void {
    this.isPlaying = false;
    this.isPaused = false;
  }

  pausePlayback(): void {
    this.isPaused = true;
  }

  resumePlayback(): void {
    this.isPaused = false;
  }

  private createStep(type: ActionType, data: Partial<FlowStep> = {}): FlowStep {
    return {
      id: uuidv4(),
      type,
      description: data.description || type,
      timestamp: Date.now(),
      ...data,
    };
  }

  async cleanup(): Promise<void> {
    this.isRecording = false;
    this.isPlaying = false;
    await this.browser?.close().catch(() => {});
  }
}
