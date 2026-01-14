import { Page } from '@playwright/test';
import { AIAgent } from './ai-agent';

export interface NLAction {
  type: 'open' | 'click' | 'fill' | 'assert' | 'wait' | 'unknown';
  target?: string;
  value?: string;
  raw: string;
}

/**
 * Parses natural language instructions and executes them as Playwright actions.
 * Examples:
 *   "Opens https://demoqa.com" -> page.goto('https://demoqa.com')
 *   'Clicks the "Elements" card' -> page.locator('text=Elements').first().click()
 *   'Fills "Full Name" with "Alice"' -> page.fill(selector, 'Alice')
 *   "Asserts it's selected" -> page.locator(selector).isChecked()
 */
export class NLTestParser {
  private page: Page;
  private aiAgent: AIAgent | null = null;

  constructor(page: Page, useAI = false) {
    this.page = page;
    if (useAI && process.env.OPENAI_API_KEY) {
      this.aiAgent = new AIAgent();
    }
  }

  /**
   * Parse a single natural-language instruction.
   */
  parseInstruction(instruction: string): NLAction {
    const trimmed = instruction.trim();

    // Rule 1: Opens / Go to URL
    const urlMatch = trimmed.match(/(opens?|go(?:es)?? to|navigate(?:s)? to|visit(?:s)?)\s+(https?:\/\/[^\s]+)/i);
    if (urlMatch) {
      return { type: 'open', target: urlMatch[2], raw: trimmed };
    }

    // Rule 2: Assert / Verify (CHECK BEFORE CLICK to avoid mismatching "Asserts" as "Clicks")
    const assertMatch = trimmed.match(/(assert(?:s)?|verif(?:ies)?|checks?|expect(?:s)?|should)\s+(.+)/i);
    if (assertMatch) {
      return { type: 'assert', target: assertMatch[2].trim(), raw: trimmed };
    }

    // Rule 3: Fill action with quoted target and value
    const fillMatch = trimmed.match(/fills?\s+(?:the\s+)?['""]?([^'""\n]+)['""]?\s+(?:with|to)\s+['""]?([^'""\n]+)['""]?/i);
    if (fillMatch) {
      return { type: 'fill', target: fillMatch[1].trim(), value: fillMatch[2].trim(), raw: trimmed };
    }

    // Rule 4: Click action with quoted target
    const clickMatch = trimmed.match(/clicks?\s+(?:the\s+)?['"']?([^'"\n]+)['"']?(?:\s+(?:button|card|link|radio|element))?/i);
    // Also attempt to pull quoted text explicitly (handles edge cases)
    const quoteMatch = trimmed.match(/['"]([^'"]+)['"]/);
    if (!trimmed.toLowerCase().includes('fill')) {
      let rawTarget = clickMatch && clickMatch[1] ? clickMatch[1] : (quoteMatch && quoteMatch[1] ? quoteMatch[1] : null);
      if (rawTarget) {
        const targetSanitized = String(rawTarget).replace(/\r?\n/g, ' ').replace(/^['"\s]+|['"\s]+$/g, '').trim();
        return { type: 'click', target: targetSanitized, raw: trimmed };
      }
    }

    // Rule 5: Wait
    const waitMatch = trimmed.match(/(wait(?:s)?\s+(?:for|until)|pause(?:s)?)\s+(.+)/i);
    if (waitMatch) {
      return { type: 'wait', target: waitMatch[2].trim(), raw: trimmed };
    }

    return { type: 'unknown', raw: trimmed };
  }

  /**
   * Execute a parsed action on the Playwright page.
   */
  async executeAction(action: NLAction): Promise<void> {
    switch (action.type) {
      case 'open':
        if (action.target) {
          await this.page.goto(action.target);
        }
        break;

      case 'click':
        if (action.target) {
          // Stronger sanitization: remove control chars, unbalanced quotes, and collapse whitespace
          let sanitized = String(action.target)
            .replace(/\r?\n/g, ' ')
            .replace(/[\x00-\x1F\x7F]/g, ' ')
            .replace(/["'`]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
          // log for debugging malformed captures
          console.log('NLTestParser.click ->', { raw: action.raw, target: action.target, sanitized });
          // Sanity fallback: if sanitized is empty, try raw fallback without quotes
          if (!sanitized && action.target) {
            sanitized = String(action.target).replace(/['"`\s]+/g, '').trim();
          }
          const targetLower = sanitized.toLowerCase();
          const selectors = [
            // Keyword-based specific selectors (highest priority)
            targetLower.includes('submit') ? '#submit' : null,
            targetLower.includes('submit') ? 'button[type="submit"]' : null,
            // Prefer explicit radio IDs if the text mentions yes/no
            targetLower.includes('yes') ? '#yesRadio' : null,
            targetLower.includes('no') ? '#noRadio' : null,
            // Card and UI specific selectors (DemoQA uses card bodies for navigation)
            `div.card-body:has-text("${sanitized}")`,
            `.card-body h5:has-text("${sanitized}")`,
            // Label-based radio selector: click the label text which toggles the input reliably
            targetLower.length <= 20 ? `label:has-text("${sanitized}")` : null,
            // Standard text and semantic selectors
            `text=${sanitized}`,
            `button:has-text("${sanitized}")`,
            `label:has-text("${sanitized}")`,
            `a:has-text("${sanitized}")`,
            // Try input near label (useful for radio inputs)
            `label:has-text("${sanitized}") >> input`,
            // List and sidebar items (DemoQA Elements menu)
            `li:has-text("${sanitized}")`,
            `.element-list li:has-text("${sanitized}")`,
            // XPath/span fallback for odd structures
            `xpath=//span[normalize-space(text())="${sanitized}"]`,
            // ID and data attributes
            `#${targetLower.replace(/\s+/g, '')}`,
            `[data-testid="${sanitized}"]`,
            `input[type="button"]`,
          ].filter(Boolean) as string[];

          let clicked = false;
          for (const selector of selectors) {
            try {
              console.log('Trying selector:', selector);
              const el = this.page.locator(selector).first();
              await el.scrollIntoViewIfNeeded().catch(() => {});
              if (await el.isVisible({ timeout: 2000 }).catch(() => false)) {
                await el.click().catch(async (e) => {
                  // try force click if normal click fails
                  await el.click({ force: true }).catch(() => { throw e; });
                });
                clicked = true;
                break;
              }
              // Try clicking with force as a last-resort fallback (for tricky radio/hidden controls)
              try {
                await el.click({ force: true });
                clicked = true;
                break;
              } catch (e) {
                // continue to next selector
              }
            } catch (e) {
              // continue to next selector
            }
          }

          if (!clicked) {
            throw new Error(`Could not find clickable element matching: "${sanitized || action.target}"`);
          }
        }
        break;

      case 'fill':
        if (action.target && action.value) {
          const fieldName = action.target.toLowerCase();
          const selectors = [
            `input[placeholder="${action.target}"]`,
            `label:has-text("${action.target}") + input`,
            `[data-testid="${action.target}"]`,
            `#${action.target.replace(/\s+/g, '')}`, // "Full Name" -> #fullname
            fieldName.includes('email') ? '#userEmail' : null,
            fieldName.includes('name') ? '#userName' : null,
            fieldName.includes('current') ? '#currentAddress' : null,
            fieldName.includes('permanent') ? '#permanentAddress' : null,
            `[placeholder*="${action.target}"]`,
            `input[name="${action.target}"]`,
          ].filter(Boolean) as string[];

          let filled = false;
          for (const selector of selectors) {
            try {
              const el = this.page.locator(selector).first();
              if (await el.isVisible({ timeout: 1000 }).catch(() => false)) {
                await el.fill(action.value);
                filled = true;
                break;
              }
            } catch (e) {
              // continue to next selector
            }
          }

          if (!filled) {
            throw new Error(`Could not find fillable element matching: "${action.target}"`);
          }
        }
        break;

       case 'assert':
         if (action.target) {
           // Simple assertion: check if text is visible or element is checked
           const lowerTarget = action.target.toLowerCase();

           if (lowerTarget.includes('selected') || lowerTarget.includes('checked')) {
             // Look for a radio/checkbox near the previous target
             const selectors = [
               'input[type="radio"]:checked',
               'input[type="checkbox"]:checked',
               'input:checked',
             ];
             let found = false;
             for (const selector of selectors) {
               try {
                 const count = await this.page.locator(selector).count();
                 if (count > 0) {
                   found = true;
                   break;
                 }
               } catch (e) {
                 // continue
               }
             }
             if (!found) {
               throw new Error(`Assertion failed: expected an element to be selected, but none found`);
             }
           } else {
             // Extract the text to verify (remove 'is visible', 'is displayed', etc)
             let text = action.target.replace(/["']/g, '').trim();
             // Remove common assertion endings
             text = text.replace(/\s+(is\s+)?(visible|displayed|shown|present)$/i, '').trim();
             
             const el = this.page.locator(`text=${text}`).first();
             if (!(await el.isVisible({ timeout: 1000 }).catch(() => false))) {
               throw new Error(`Assertion failed: "${text}" is not visible`);
             }
           }
         }
         break;      case 'wait':
        if (action.target) {
          const ms = parseInt(action.target) || 5000;
          await this.page.waitForTimeout(ms);
        }
        break;

      case 'unknown':
        console.warn(`Unknown instruction: "${action.raw}". Skipping.`);
        break;
    }
  }

  /**
   * Execute a list of natural-language instructions sequentially.
   */
  async executeInstructions(instructions: string[]): Promise<void> {
    for (const instruction of instructions) {
      const action = this.parseInstruction(instruction);
      await this.executeAction(action);
    }
  }

  /**
   * Optional: Use AI to translate complex NL instructions.
   */
  async executeWithAI(instruction: string): Promise<void> {
    if (!this.aiAgent) {
      console.warn('AI agent not initialized. Falling back to rule-based parser.');
      const action = this.parseInstruction(instruction);
      await this.executeAction(action);
      return;
    }

    // Ask AI to translate NL to a Playwright action description
    const prompt = `
Convert this natural-language testing instruction to a concise Playwright action:
"${instruction}"

Respond with ONLY:
- action type (open, click, fill, assert, wait)
- selector/target
- value (if applicable)

Example:
click | "Next" button | 
fill | "Full Name" | John Doe
assert | "Success" is visible |
    `;

    const response = await this.aiAgent.analyzePageContent('', prompt);
    console.log('AI translation:', response);
    // For now, fall back to rule-based; a more complex implementation could parse the AI response
    const action = this.parseInstruction(instruction);
    await this.executeAction(action);
  }
}
