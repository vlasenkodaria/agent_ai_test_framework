# AI Test Framework for DemoQA

A modern test automation framework combining Playwright, TypeScript, and AI agents for intelligent testing of the DemoQA website.

## Features

- **Playwright Integration**: Cross-browser testing (Chromium, Firefox)
- **TypeScript**: Fully typed test code for better reliability
- **AI Agent**: OpenAI-powered analysis and test generation
- **Page Helpers**: Utility classes for common testing operations
- **Modular Architecture**: Organized test structure with agents, utils, and tests

## Project Structure

```
src/
├── agents/
│   └── ai-agent.ts          # AI-powered test analysis and generation
├── tests/
│   └── demoqa.spec.ts       # Test specifications for DemoQA
├── utils/
│   └── page-helper.ts       # Helper functions for page interactions
playwright.config.ts          # Playwright configuration
tsconfig.json                 # TypeScript configuration
package.json                  # Dependencies and scripts
```

## Getting Started

### Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
Create a `.env` file in the root directory:
```
OPENAI_API_KEY=your_api_key_here
```

### Running Tests

```bash
# Run all tests
npm test

# Run tests with UI mode
npm test:ui

# Run tests in debug mode
npm test:debug

# Build TypeScript
npm run build

# Watch mode for development
npm run dev
```

## Test Categories

### 1. AI Analysis Tests
- Analyze homepage content
- Get AI-suggested test scenarios
- Explore different sections (Forms, Widgets, Elements)

### 2. Form Testing
- Text box forms with AI-generated scripts
- Form validation
- Multi-field form submission

### 3. Widget Testing
- Interactive widget exploration
- Widget state management
- Widget-specific validations

## AI Agent Capabilities

- **Content Analysis**: Understand page structure and content
- **Test Generation**: Generate Playwright test scripts
- **Scenario Suggestion**: Recommend important test scenarios
- **Conversational**: Maintains context across multiple interactions

## Configuration

### Playwright Config (`playwright.config.ts`)
- Target URL: https://demoqa.com
- Browsers: Chromium, Firefox
- Screenshots: On failure only
- Tracing: On first retry

### TypeScript Config (`tsconfig.json`)
- Target: ES2020
- Strict mode enabled
- Path aliases for clean imports

## Development

```bash
# Format code
npm run format

# Lint code
npm run lint

# Build project
npm run build
```

## Environment Variables

- `OPENAI_API_KEY`: Required for AI agent functionality

## Dependencies

### Dev Dependencies
- `@playwright/test`: Testing framework
- `typescript`: Language support
- `eslint`: Code linting
- `prettier`: Code formatting

### Production Dependencies
- `openai`: AI API client
- `axios`: HTTP client
- `dotenv`: Environment variable management

## Notes

- Tests require a valid OpenAI API key
- All tests target the DemoQA staging environment
- HTML reports generated in `playwright-report/` directory
- Screenshots and traces saved on test failures
