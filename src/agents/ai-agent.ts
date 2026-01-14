import { OpenAI } from 'openai';
import * as fs from 'fs';
import * as path from 'path';

export class AIAgent {
  private client: OpenAI;
  private conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }> = [];

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is not set');
    }
    this.client = new OpenAI({ apiKey });
  }

  async analyzePageContent(pageContent: string, objective: string): Promise<string> {
    this.conversationHistory.push({
      role: 'user',
      content: `Analyze this webpage content and help me achieve: "${objective}"\n\nPage Content:\n${pageContent}`,
    });

    const response = await this.client.chat.completions.create({
      model: 'gpt-4',
      messages: this.conversationHistory,
      temperature: 0.7,
    });

    const assistantMessage = response.choices[0].message.content || '';
    this.conversationHistory.push({
      role: 'assistant',
      content: assistantMessage,
    });

    return assistantMessage;
  }

  async generateTestScript(pageDescription: string): Promise<string> {
    const message = `Based on this page description: "${pageDescription}", generate a detailed Playwright test script in TypeScript. Include selectors and actions.`;

    this.conversationHistory.push({
      role: 'user',
      content: message,
    });

    const response = await this.client.chat.completions.create({
      model: 'gpt-4',
      messages: this.conversationHistory,
      temperature: 0.3,
    });

    const script = response.choices[0].message.content || '';
    this.conversationHistory.push({
      role: 'assistant',
      content: script,
    });

    return script;
  }

  async suggestTestScenarios(pageUrl: string): Promise<string[]> {
    const message = `For the URL "${pageUrl}", suggest 5 important test scenarios that should be automated. Return as a numbered list.`;

    this.conversationHistory.push({
      role: 'user',
      content: message,
    });

    const response = await this.client.chat.completions.create({
      model: 'gpt-4',
      messages: this.conversationHistory,
      temperature: 0.5,
    });

    const scenarios = response.choices[0].message.content || '';
    this.conversationHistory.push({
      role: 'assistant',
      content: scenarios,
    });

    return scenarios.split('\n').filter(s => s.trim().length > 0);
  }

  resetConversation(): void {
    this.conversationHistory = [];
  }
}
