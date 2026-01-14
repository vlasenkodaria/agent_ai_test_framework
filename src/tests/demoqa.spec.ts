import { nlTest } from '../fixtures/nl-test.fixture';

nlTest('Homepage navigation', `
Opens https://demoqa.com
Asserts Elements is visible
`);

nlTest('Navigate to Elements section', `
Opens https://demoqa.com
Clicks Elements
Asserts Text Box is visible
`);

nlTest('Navigate to Forms section', `
Opens https://demoqa.com
Clicks Forms
Asserts Practice Form is visible
`);

nlTest('Navigate to Widgets section', `
Opens https://demoqa.com
Clicks Widgets
Asserts Select is visible
`);
