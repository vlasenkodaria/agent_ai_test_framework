import { test as base, Page } from '@playwright/test';
import { NLTestParser } from '../agents/nl-test-parser';

/**
 * Custom fixture that provides NL test helpers.
 * 
 * Usage Option 1 - Individual commands:
 *   test('My test', async ({ nl }) => {
 *     await nl('Opens https://demoqa.com');
 *     await nl('Clicks the "Elements" card');
 *   });
 *
 * Usage Option 2 - Template string (no await):
 *   test('My test', ({ runNL }) => {
 *     runNL(`
 *       Opens https://demoqa.com
 *       Clicks the "Elements" card
 *       Clicks "Radio Button"
 *     `);
 *   });
 */
export type NLTestFixtures = {
  nl: (instruction: string) => Promise<void>;
  runNL: (instructions: string) => Promise<void>;
};

export const test = base.extend<NLTestFixtures>({
  nl: async ({ page }, use) => {
    const parser = new NLTestParser(page);
    const nl = async (instruction: string) => {
      const action = parser.parseInstruction(instruction);
      await parser.executeAction(action);
    };
    await use(nl);
  },

  runNL: async ({ page }, use) => {
    const parser = new NLTestParser(page);
    const runNL = async (instructions: string) => {
      // Split by newlines, trim whitespace, filter empty lines
      const lines = instructions
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);

      // Execute each instruction sequentially
      for (const instruction of lines) {
        const action = parser.parseInstruction(instruction);
        await parser.executeAction(action);
      }
    };
    await use(runNL);
  },
});

export { expect } from '@playwright/test';

/**
 * Simplified wrapper for natural-language tests.
 * Displays NL instructions as test documentation and executes them.
 *
 * Usage:
 *   nlTest('My test', `
 *     Opens https://demoqa.com
 *     Clicks "Elements"
 *   `);
 *
 * The instructions appear in:
 * - Console output
 * - Playwright HTML report
 * - Test logs
 */
export function nlTest(
  testName: string,
  instructions: string
): void {
  // Clean and format instructions for display
  const cleanInstructions = instructions
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .join('\n');

  test(testName, async ({ runNL, page }) => {
    // Log instructions at the start of the test
    console.log('\n=== Test Instructions ===');
    console.log(cleanInstructions);
    console.log('========================\n');

    // Inject instructions into page for visual debugging (optional)
    await page.evaluate((instr) => {
      console.log('Test steps:', instr);
    }, cleanInstructions);

    // Execute the instructions
    await runNL(instructions);
  });
}
