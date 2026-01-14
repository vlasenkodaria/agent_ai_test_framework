import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  await page.goto('https://demoqa.com/radio-button');
  await page.waitForLoadState('networkidle');
  
  // Get the HTML content of the radio button section
  const radioSection = await page.locator('.custom-control').all();
  
  console.log('Found', radioSection.length, 'radio controls');
  
  for (let i = 0; i < radioSection.length; i++) {
    const html = await radioSection[i].innerHTML();
    console.log(`\n=== Radio ${i} ===`);
    console.log(html);
  }
  
  // Try to find "Yes" text
  console.log('\n=== Searching for "Yes" ===');
  const yesElements = await page.locator('text=Yes').all();
  console.log('Found', yesElements.length, 'elements with "Yes"');
  
  for (let i = 0; i < yesElements.length; i++) {
    const html = await yesElements[i].innerHTML();
    const tag = await yesElements[i].evaluate(el => el.tagName);
    console.log(`\nElement ${i} (${tag}):`);
    console.log(html);
  }
  
  // Check for input[value="Yes"]
  console.log('\n=== Looking for input[value="Yes"] ===');
  const yesRadio = await page.locator('input[value="Yes"]').all();
  console.log('Found', yesRadio.length, 'inputs with value="Yes"');
  
  // Check all radio inputs
  console.log('\n=== All radio inputs ===');
  const allRadios = await page.locator('input[type="radio"]').all();
  console.log('Found', allRadios.length, 'radio inputs total');
  
  for (let i = 0; i < allRadios.length; i++) {
    const value = await allRadios[i].getAttribute('value');
    const id = await allRadios[i].getAttribute('id');
    const name = await allRadios[i].getAttribute('name');
    console.log(`Radio ${i}: value="${value}", id="${id}", name="${name}"`);
  }
  
  await browser.close();
})();
