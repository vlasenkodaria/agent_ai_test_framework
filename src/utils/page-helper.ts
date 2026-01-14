import { Page } from '@playwright/test';

export class PageHelper {
  private page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async getPageContent(): Promise<string> {
    return await this.page.content();
  }

  async extractText(selector: string): Promise<string> {
    return await this.page.textContent(selector) || '';
  }

  async fillForm(selectors: Record<string, string>): Promise<void> {
    for (const [selector, value] of Object.entries(selectors)) {
      await this.page.fill(selector, value);
    }
  }

  async clickButton(selector: string): Promise<void> {
    await this.page.click(selector);
  }

  async waitForElement(selector: string, timeout: number = 5000): Promise<void> {
    await this.page.waitForSelector(selector, { timeout });
  }

  async getAllText(): Promise<string> {
    const bodyContent = await this.page.textContent('body');
    return bodyContent || '';
  }
}
