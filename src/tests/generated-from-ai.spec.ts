import { nlTest } from '../fixtures/nl-test.fixture';

nlTest('Text box form submit', `
  Opens https://demoqa.com/text-box
  Fills "Full Name" with "Alice Tester"
  Fills "Email" with "alice.tester@example.com"
  Fills "Current Address" with "123 Test St"
  Fills "Permanent Address" with "456 Permanent Ave"
  Clicks the Submit button
  Asserts "Alice Tester" is visible
  Asserts "alice.tester@example.com" is visible
`);
