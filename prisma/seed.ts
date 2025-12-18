import { PrismaClient, Role, TicketStatus, TicketPriority } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

async function main() {
  console.log('Seeding database...');

  // Clear existing data
  await prisma.articleFeedback.deleteMany();
  await prisma.kBArticle.deleteMany();
  await prisma.kBCategory.deleteMany();
  await prisma.ticketTag.deleteMany();
  await prisma.ticketWatcher.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.ticketMessage.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.sLARule.deleteMany();
  await prisma.cannedResponse.deleteMany();
  await prisma.apiKey.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.outboxEmail.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  // Create organizations
  const org1 = await prisma.organization.create({
    data: {
      id: 'org_acme',
      name: 'Acme Corporation',
      slug: 'acme',
    },
  });

  const org2 = await prisma.organization.create({
    data: {
      id: 'org_globex',
      name: 'Globex Industries',
      slug: 'globex',
    },
  });

  console.log('Created organizations:', org1.slug, org2.slug);

  // Create users with hashed passwords
  const passwordHash = await hashPassword('password123');

  // Org 1 users
  const acmeOwner = await prisma.user.create({
    data: {
      id: 'user_acme_owner',
      email: 'owner@acme.test',
      name: 'Alice Owner',
      passwordHash,
    },
  });

  const acmeAdmin = await prisma.user.create({
    data: {
      id: 'user_acme_admin',
      email: 'admin@acme.test',
      name: 'Bob Admin',
      passwordHash,
    },
  });

  const acmeAgent = await prisma.user.create({
    data: {
      id: 'user_acme_agent',
      email: 'agent@acme.test',
      name: 'Charlie Agent',
      passwordHash,
    },
  });

  const acmeRequester = await prisma.user.create({
    data: {
      id: 'user_acme_requester',
      email: 'requester@acme.test',
      name: 'Diana Requester',
      passwordHash,
    },
  });

  // Org 2 users
  const globexOwner = await prisma.user.create({
    data: {
      id: 'user_globex_owner',
      email: 'owner@globex.test',
      name: 'Eve Owner',
      passwordHash,
    },
  });

  const globexAdmin = await prisma.user.create({
    data: {
      id: 'user_globex_admin',
      email: 'admin@globex.test',
      name: 'Frank Admin',
      passwordHash,
    },
  });

  const globexAgent = await prisma.user.create({
    data: {
      id: 'user_globex_agent',
      email: 'agent@globex.test',
      name: 'Grace Agent',
      passwordHash,
    },
  });

  const globexRequester = await prisma.user.create({
    data: {
      id: 'user_globex_requester',
      email: 'requester@globex.test',
      name: 'Henry Requester',
      passwordHash,
    },
  });

  console.log('Created users');

  // Create memberships
  await prisma.membership.createMany({
    data: [
      { orgId: org1.id, userId: acmeOwner.id, role: Role.OWNER },
      { orgId: org1.id, userId: acmeAdmin.id, role: Role.ADMIN },
      { orgId: org1.id, userId: acmeAgent.id, role: Role.AGENT },
      { orgId: org1.id, userId: acmeRequester.id, role: Role.REQUESTER },
      { orgId: org2.id, userId: globexOwner.id, role: Role.OWNER },
      { orgId: org2.id, userId: globexAdmin.id, role: Role.ADMIN },
      { orgId: org2.id, userId: globexAgent.id, role: Role.AGENT },
      { orgId: org2.id, userId: globexRequester.id, role: Role.REQUESTER },
    ],
  });

  console.log('Created memberships');

  // Create tags for Org 1
  const tag1 = await prisma.tag.create({
    data: { orgId: org1.id, name: 'billing' },
  });
  const tag2 = await prisma.tag.create({
    data: { orgId: org1.id, name: 'technical' },
  });
  const tag3 = await prisma.tag.create({
    data: { orgId: org1.id, name: 'urgent' },
  });

  // Create tags for Org 2
  await prisma.tag.create({
    data: { orgId: org2.id, name: 'support' },
  });
  await prisma.tag.create({
    data: { orgId: org2.id, name: 'feature-request' },
  });

  console.log('Created tags');

  // Create SLA rules for Org 1
  await prisma.sLARule.createMany({
    data: [
      { orgId: org1.id, priority: TicketPriority.URGENT, firstResponseHours: 1, resolutionHours: 4 },
      { orgId: org1.id, priority: TicketPriority.HIGH, firstResponseHours: 4, resolutionHours: 24 },
      { orgId: org1.id, priority: TicketPriority.MEDIUM, firstResponseHours: 8, resolutionHours: 48 },
      { orgId: org1.id, priority: TicketPriority.LOW, firstResponseHours: 24, resolutionHours: 72 },
    ],
  });

  // Create SLA rules for Org 2
  await prisma.sLARule.createMany({
    data: [
      { orgId: org2.id, priority: TicketPriority.URGENT, firstResponseHours: 2, resolutionHours: 8 },
      { orgId: org2.id, priority: TicketPriority.HIGH, firstResponseHours: 8, resolutionHours: 48 },
      { orgId: org2.id, priority: TicketPriority.MEDIUM, firstResponseHours: 24, resolutionHours: 96 },
      { orgId: org2.id, priority: TicketPriority.LOW, firstResponseHours: 48, resolutionHours: 168 },
    ],
  });

  console.log('Created SLA rules');

  // Create canned responses for Org 1
  await prisma.cannedResponse.createMany({
    data: [
      {
        orgId: org1.id,
        title: 'Greeting',
        body: 'Hello! Thank you for contacting Acme Support. How can I help you today?',
      },
      {
        orgId: org1.id,
        title: 'Request More Info',
        body: 'Thank you for reaching out. Could you please provide more details about your issue so we can assist you better?',
      },
      {
        orgId: org1.id,
        title: 'Issue Resolved',
        body: 'I\'m glad we could resolve your issue! If you have any other questions, please don\'t hesitate to reach out.',
      },
      {
        orgId: org1.id,
        title: 'Escalation Notice',
        body: 'I\'m escalating this issue to our senior team for further investigation. You will hear back from us within 24 hours.',
      },
    ],
  });

  // Create canned responses for Org 2
  await prisma.cannedResponse.createMany({
    data: [
      {
        orgId: org2.id,
        title: 'Welcome',
        body: 'Welcome to Globex Support! We\'re here to help.',
      },
      {
        orgId: org2.id,
        title: 'Closing Ticket',
        body: 'We\'re closing this ticket as resolved. Please reopen if you need further assistance.',
      },
    ],
  });

  console.log('Created canned responses');

  // Create tickets for Org 1
  const ticket1 = await prisma.ticket.create({
    data: {
      id: 'ticket_acme_1',
      orgId: org1.id,
      requesterId: acmeRequester.id,
      subject: 'Cannot login to my account',
      status: TicketStatus.OPEN,
      priority: TicketPriority.HIGH,
      assigneeId: acmeAgent.id,
      firstResponseDueAt: new Date(Date.now() + 4 * 60 * 60 * 1000),
    },
  });

  const ticket2 = await prisma.ticket.create({
    data: {
      id: 'ticket_acme_2',
      orgId: org1.id,
      requesterId: acmeRequester.id,
      subject: 'Billing question about my invoice',
      status: TicketStatus.PENDING,
      priority: TicketPriority.MEDIUM,
      assigneeId: acmeAgent.id,
    },
  });

  const ticket3 = await prisma.ticket.create({
    data: {
      id: 'ticket_acme_3',
      orgId: org1.id,
      requesterId: acmeRequester.id,
      subject: 'Feature request: Dark mode',
      status: TicketStatus.OPEN,
      priority: TicketPriority.LOW,
    },
  });

  // Create ticket for Org 2 (for tenant isolation testing)
  const ticket4 = await prisma.ticket.create({
    data: {
      id: 'ticket_globex_1',
      orgId: org2.id,
      requesterId: globexRequester.id,
      subject: 'Globex product issue',
      status: TicketStatus.OPEN,
      priority: TicketPriority.MEDIUM,
      assigneeId: globexAgent.id,
    },
  });

  console.log('Created tickets');

  // Add tags to tickets
  await prisma.ticketTag.createMany({
    data: [
      { ticketId: ticket1.id, tagId: tag2.id },
      { ticketId: ticket1.id, tagId: tag3.id },
      { ticketId: ticket2.id, tagId: tag1.id },
    ],
  });

  // Create ticket messages
  await prisma.ticketMessage.create({
    data: {
      orgId: org1.id,
      ticketId: ticket1.id,
      authorId: acmeRequester.id,
      body: 'I\'ve been trying to login for the past hour but keep getting an error message saying "Invalid credentials". I\'m sure my password is correct.',
      isInternal: false,
    },
  });

  await prisma.ticketMessage.create({
    data: {
      orgId: org1.id,
      ticketId: ticket2.id,
      authorId: acmeRequester.id,
      body: 'I received my invoice for last month but the amount seems higher than expected. Can you help me understand the charges?',
      isInternal: false,
    },
  });

  await prisma.ticketMessage.create({
    data: {
      orgId: org1.id,
      ticketId: ticket2.id,
      authorId: acmeAgent.id,
      body: 'Thank you for reaching out. Let me look into your account and get back to you with the details.',
      isInternal: false,
    },
  });

  await prisma.ticketMessage.create({
    data: {
      orgId: org2.id,
      ticketId: ticket4.id,
      authorId: globexRequester.id,
      body: 'The product I received was damaged during shipping.',
      isInternal: false,
    },
  });

  console.log('Created ticket messages');

  // Create KB categories for Org 1
  const cat1 = await prisma.kBCategory.create({
    data: {
      orgId: org1.id,
      slug: 'getting-started',
      title: 'Getting Started',
      sortOrder: 1,
    },
  });

  const cat2 = await prisma.kBCategory.create({
    data: {
      orgId: org1.id,
      slug: 'account-management',
      title: 'Account Management',
      sortOrder: 2,
    },
  });

  const cat3 = await prisma.kBCategory.create({
    data: {
      orgId: org1.id,
      slug: 'billing',
      title: 'Billing & Payments',
      sortOrder: 3,
    },
  });

  // Create KB categories for Org 2
  await prisma.kBCategory.create({
    data: {
      orgId: org2.id,
      slug: 'products',
      title: 'Product Information',
      sortOrder: 1,
    },
  });

  console.log('Created KB categories');

  // Create KB articles for Org 1
  await prisma.kBArticle.create({
    data: {
      orgId: org1.id,
      categoryId: cat1.id,
      slug: 'welcome-to-acme',
      title: 'Welcome to Acme',
      bodyMarkdown: `# Welcome to Acme

Thank you for choosing Acme Corporation! This guide will help you get started with our services.

## Quick Start

1. **Create your account** - Sign up at our registration page
2. **Verify your email** - Check your inbox for a verification link
3. **Complete your profile** - Add your details and preferences
4. **Start exploring** - Browse our features and services

## Need Help?

If you have any questions, don't hesitate to:
- Browse our [Knowledge Base](/help)
- Contact our [Support Team](/portal/tickets/new)

We're here to help you succeed!`,
      published: true,
    },
  });

  await prisma.kBArticle.create({
    data: {
      orgId: org1.id,
      categoryId: cat1.id,
      slug: 'system-requirements',
      title: 'System Requirements',
      bodyMarkdown: `# System Requirements

## Supported Browsers

- Chrome (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)
- Edge (latest 2 versions)

## Minimum Requirements

- **Internet Connection**: Broadband (1 Mbps or faster)
- **Screen Resolution**: 1280x720 or higher
- **JavaScript**: Must be enabled

## Mobile Support

Our platform is fully responsive and works on:
- iOS 14 or later
- Android 10 or later`,
      published: true,
    },
  });

  await prisma.kBArticle.create({
    data: {
      orgId: org1.id,
      categoryId: cat2.id,
      slug: 'password-reset',
      title: 'How to Reset Your Password',
      bodyMarkdown: `# How to Reset Your Password

If you've forgotten your password, follow these steps to reset it:

## Step 1: Go to Login Page

Navigate to the login page and click on "Forgot Password?"

## Step 2: Enter Your Email

Enter the email address associated with your account.

## Step 3: Check Your Email

You'll receive an email with a password reset link. The link expires in 24 hours.

## Step 4: Create New Password

Click the link and enter your new password. Make sure it:
- Is at least 8 characters long
- Contains at least one uppercase letter
- Contains at least one number

## Still Having Issues?

If you're not receiving the reset email:
1. Check your spam folder
2. Make sure you're using the correct email
3. Contact support if the problem persists`,
      published: true,
    },
  });

  await prisma.kBArticle.create({
    data: {
      orgId: org1.id,
      categoryId: cat3.id,
      slug: 'understanding-your-invoice',
      title: 'Understanding Your Invoice',
      bodyMarkdown: `# Understanding Your Invoice

This guide explains the different sections of your monthly invoice.

## Invoice Sections

### Header
- Invoice number
- Invoice date
- Due date
- Your account information

### Line Items
Each service you're subscribed to appears as a separate line item with:
- Description
- Quantity
- Unit price
- Total

### Summary
- Subtotal
- Taxes
- Credits (if any)
- **Total Due**

## Payment Methods

We accept:
- Credit cards (Visa, Mastercard, Amex)
- Bank transfer
- PayPal

## Questions?

Contact our billing team for any invoice-related questions.`,
      published: true,
    },
  });

  // Unpublished draft article
  await prisma.kBArticle.create({
    data: {
      orgId: org1.id,
      categoryId: cat2.id,
      slug: 'advanced-settings',
      title: 'Advanced Settings Guide',
      bodyMarkdown: `# Advanced Settings Guide

**DRAFT - NOT YET PUBLISHED**

This article is still being written...`,
      published: false,
    },
  });

  console.log('Created KB articles');

  // Create some article feedback
  await prisma.articleFeedback.createMany({
    data: [
      { orgId: org1.id, articleId: (await prisma.kBArticle.findFirst({ where: { slug: 'welcome-to-acme' } }))!.id, wasHelpful: true },
      { orgId: org1.id, articleId: (await prisma.kBArticle.findFirst({ where: { slug: 'welcome-to-acme' } }))!.id, wasHelpful: true },
      { orgId: org1.id, articleId: (await prisma.kBArticle.findFirst({ where: { slug: 'password-reset' } }))!.id, wasHelpful: true },
      { orgId: org1.id, articleId: (await prisma.kBArticle.findFirst({ where: { slug: 'password-reset' } }))!.id, wasHelpful: false },
    ],
  });

  console.log('Created article feedback');

  // Create sample audit logs
  await prisma.auditLog.createMany({
    data: [
      {
        orgId: org1.id,
        actorId: acmeOwner.id,
        action: 'CREATE',
        entityType: 'Organization',
        entityId: org1.id,
        afterJson: JSON.stringify({ name: org1.name, slug: org1.slug }),
      },
      {
        orgId: org1.id,
        actorId: acmeAdmin.id,
        action: 'UPDATE_ROLE',
        entityType: 'Membership',
        entityId: acmeAgent.id,
        beforeJson: JSON.stringify({ role: 'REQUESTER' }),
        afterJson: JSON.stringify({ role: 'AGENT' }),
      },
    ],
  });

  console.log('Created audit logs');

  // Create sample outbox emails
  await prisma.outboxEmail.createMany({
    data: [
      {
        orgId: org1.id,
        toEmail: acmeRequester.email,
        subject: 'Welcome to Acme Support',
        bodyText: 'Thank you for creating an account with Acme Corporation. We\'re excited to have you!',
      },
      {
        orgId: org1.id,
        toEmail: acmeRequester.email,
        subject: 'Your ticket #ticket_acme_1 has been received',
        bodyText: 'We\'ve received your support request and will get back to you shortly.',
      },
    ],
  });

  console.log('Created outbox emails');

  console.log('Seeding completed successfully!');
  console.log('\n--- Demo Credentials ---');
  console.log('All accounts use password: password123\n');
  console.log('Acme Corporation (slug: acme):');
  console.log('  Owner:     owner@acme.test');
  console.log('  Admin:     admin@acme.test');
  console.log('  Agent:     agent@acme.test');
  console.log('  Requester: requester@acme.test');
  console.log('\nGlobex Industries (slug: globex):');
  console.log('  Owner:     owner@globex.test');
  console.log('  Admin:     admin@globex.test');
  console.log('  Agent:     agent@globex.test');
  console.log('  Requester: requester@globex.test');
}

main()
  .catch((e) => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
