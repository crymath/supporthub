import { test, expect } from '@playwright/test';

// Helper to login
async function login(page: any, email: string, password: string) {
  await page.goto('/login');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/(portal|app)/, { timeout: 10000 });
}

// Unique ticket subject for this test run
const TICKET_SUBJECT = `Test Ticket ${Date.now()}`;
const TICKET_BODY = 'This is a test ticket body for E2E testing.';
const AGENT_REPLY = 'Thank you for your message. This is the agent reply.';
const INTERNAL_NOTE = 'Internal note: This should NOT be visible to the requester.';

let createdTicketId: string;

test.describe.serial('Support Flow', () => {
  test('1. Requester can login, create ticket, and view it', async ({ page }) => {
    // Login as requester
    await login(page, 'requester@acme.test', 'password123');
    await expect(page).toHaveURL(/\/portal/);

    // Navigate to create ticket
    await page.click('text=New Ticket');
    await expect(page).toHaveURL(/\/portal\/tickets\/new/);

    // Fill out the form
    await page.fill('input[id="subject"]', TICKET_SUBJECT);
    await page.fill('textarea[id="description"]', TICKET_BODY);
    await page.click('button[type="submit"]');

    // Wait for redirect to ticket page
    await page.waitForURL(/\/portal\/tickets\//, { timeout: 10000 });

    // Extract ticket ID from URL
    const url = page.url();
    const match = url.match(/\/portal\/tickets\/([^/]+)/);
    expect(match).toBeTruthy();
    createdTicketId = match![1];

    // Verify ticket content is displayed
    await expect(page.locator('h1')).toContainText(TICKET_SUBJECT);
    await expect(page.locator('text=' + TICKET_BODY)).toBeVisible();
  });

  test('2. Agent can see ticket in inbox and reply publicly', async ({ page }) => {
    // Login as agent
    await login(page, 'agent@acme.test', 'password123');

    // Go to agent inbox
    await page.goto('/app/inbox');
    await expect(page).toHaveURL(/\/app\/inbox/);

    // Wait for the inbox content to load
    await page.waitForLoadState('networkidle');

    // Wait for ticket list to appear and find our ticket
    const ticketLink = page.locator(`a:has-text("${TICKET_SUBJECT}")`);
    await expect(ticketLink).toBeVisible({ timeout: 10000 });
    await ticketLink.click();

    await page.waitForURL(/\/app\/tickets\//);

    // Verify we're on the ticket page
    await expect(page.locator('h1')).toContainText(TICKET_SUBJECT);

    // Select public reply (should be default)
    await page.click('text=Public reply');

    // Add a reply
    await page.fill('textarea[aria-label="Reply message"]', AGENT_REPLY);
    await page.click('button:has-text("Send Reply")');

    // Wait for reply to appear
    await page.waitForSelector(`text=${AGENT_REPLY}`);
    await expect(page.locator(`text=${AGENT_REPLY}`)).toBeVisible();
  });

  test('3. Requester sees agent reply', async ({ page }) => {
    // Login as requester
    await login(page, 'requester@acme.test', 'password123');

    // Go directly to the ticket
    await page.goto(`/portal/tickets/${createdTicketId}`);

    // Verify agent reply is visible
    await expect(page.locator(`text=${AGENT_REPLY}`)).toBeVisible();
  });

  test('4. Agent adds internal note - requester must NOT see it', async ({ page }) => {
    // Login as agent
    await login(page, 'agent@acme.test', 'password123');

    // Go to the ticket
    await page.goto(`/app/tickets/${createdTicketId}`);

    // Select internal note
    await page.click('text=Internal note');

    // Add internal note
    await page.fill('textarea[aria-label="Internal note"]', INTERNAL_NOTE);
    await page.click('button:has-text("Add Internal Note")');

    // Wait for note to appear
    await page.waitForSelector(`text=${INTERNAL_NOTE}`);
    await expect(page.locator(`text=${INTERNAL_NOTE}`)).toBeVisible();

    // Internal Note badge should be visible
    await expect(page.locator('text=Internal Note').first()).toBeVisible();
  });

  test('4b. Requester cannot see internal note', async ({ page }) => {
    // Login as requester
    await login(page, 'requester@acme.test', 'password123');

    // Go to the ticket
    await page.goto(`/portal/tickets/${createdTicketId}`);

    // Verify agent reply IS visible
    await expect(page.locator(`text=${AGENT_REPLY}`)).toBeVisible();

    // Verify internal note is NOT visible
    await expect(page.locator(`text=${INTERNAL_NOTE}`)).not.toBeVisible();
  });
});

test.describe('Tenant Isolation', () => {
  test('5. User from Org A cannot access ticket from Org B', async ({ page }) => {
    // Login as Acme requester
    await login(page, 'requester@acme.test', 'password123');

    // Try to access Globex ticket by guessing the ID
    // The seed creates a ticket with ID 'ticket_globex_1'
    await page.goto('/portal/tickets/ticket_globex_1');

    // Should get 404 or be redirected
    // The ticket should not be found because of tenant isolation
    const content = await page.content();

    // Either the page shows 404 or redirects
    const is404 = content.includes('404') ||
                  content.includes('not found') ||
                  content.includes('Not Found');
    const isRedirected = page.url().includes('/portal/tickets') && !page.url().includes('ticket_globex_1');

    expect(is404 || isRedirected).toBeTruthy();
  });

  test('5b. Agent from Org A cannot see Org B tickets in inbox', async ({ page }) => {
    // Login as Acme agent
    await login(page, 'agent@acme.test', 'password123');

    // Go to agent inbox
    await page.goto('/app/inbox');
    await page.waitForLoadState('networkidle');

    // The Globex ticket subject should not be visible
    await expect(page.locator('text=Globex product issue')).not.toBeVisible();
  });
});

test.describe('API Keys', () => {
  test('6. Admin can create API key and it is only shown once', async ({ page }) => {
    // Login as admin
    await login(page, 'admin@acme.test', 'password123');

    // Navigate to API keys page
    await page.goto('/app/admin/api-keys');
    await expect(page).toHaveURL(/\/app\/admin\/api-keys/);

    // Create a new API key
    const keyName = `Test Key ${Date.now()}`;
    await page.fill('input[aria-label="API key name"]', keyName);
    await page.click('button:has-text("Create Key")');

    // Wait for success message with the key
    await page.waitForSelector('text=API Key Created Successfully');

    // The key should be displayed - target the full key in the success alert (bg-green-100)
    const keyElement = page.locator('code.bg-green-100');
    await expect(keyElement).toBeVisible();

    // Get the displayed key
    const displayedKey = await keyElement.textContent();
    expect(displayedKey).toBeTruthy();
    expect(displayedKey).toMatch(/^shk_[a-f0-9]+$/);

    // Refresh the page
    await page.reload();
    await page.waitForLoadState('networkidle');

    // The full key should no longer be visible (success alert is gone)
    await expect(page.locator('code.bg-green-100')).not.toBeVisible();

    // But the key name and truncated prefix should be visible in the list
    await expect(page.locator(`text=${keyName}`)).toBeVisible();
    // The truncated key shows as "shk_xxxxxxxx..."
    await expect(page.locator('code.bg-gray-100').first()).toBeVisible();
  });
});
