import { z } from 'zod';

// User validation
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

// Ticket validation
export const createTicketSchema = z.object({
  subject: z.string().min(5, 'Subject must be at least 5 characters').max(200, 'Subject too long'),
  body: z.string().min(10, 'Message must be at least 10 characters').max(10000, 'Message too long'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
});

export const ticketReplySchema = z.object({
  body: z.string().min(1, 'Message cannot be empty').max(10000, 'Message too long'),
  isInternal: z.boolean().optional(),
});

export const updateTicketSchema = z.object({
  status: z.enum(['OPEN', 'PENDING', 'RESOLVED', 'CLOSED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  assigneeId: z.string().nullable().optional(),
});

// KB validation
export const createArticleSchema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  title: z.string().min(3, 'Title must be at least 3 characters').max(200, 'Title too long'),
  slug: z.string().min(3, 'Slug must be at least 3 characters').max(100, 'Slug too long')
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  bodyMarkdown: z.string().min(10, 'Content must be at least 10 characters'),
  published: z.boolean().optional(),
});

export const updateArticleSchema = createArticleSchema.partial();

export const createCategorySchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters').max(100, 'Title too long'),
  slug: z.string().min(2, 'Slug must be at least 2 characters').max(50, 'Slug too long')
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  sortOrder: z.number().int().min(0).optional(),
});

// SLA validation
export const slaRuleSchema = z.object({
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  firstResponseHours: z.number().int().min(1).max(168),
  resolutionHours: z.number().int().min(1).max(720).nullable().optional(),
});

// API key validation
export const createApiKeySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50, 'Name too long'),
});

// User invitation validation
export const inviteUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum(['ADMIN', 'AGENT', 'REQUESTER']),
});

// Canned response validation
export const cannedResponseSchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters').max(100, 'Title too long'),
  body: z.string().min(10, 'Body must be at least 10 characters').max(5000, 'Body too long'),
});

// Tag validation
export const createTagSchema = z.object({
  name: z.string().min(2, 'Tag name must be at least 2 characters').max(30, 'Tag name too long')
    .regex(/^[a-z0-9-]+$/, 'Tag can only contain lowercase letters, numbers, and hyphens'),
});

// Article feedback validation
export const articleFeedbackSchema = z.object({
  wasHelpful: z.boolean(),
});

// Organization settings validation
export const orgSettingsSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name too long'),
});

// File upload validation
export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export function validateFileUpload(file: File): { valid: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: 'File size exceeds 10MB limit' };
  }

  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return { valid: false, error: 'File type not allowed' };
  }

  return { valid: true };
}

// Sanitize filename for storage
export function sanitizeFilename(filename: string): string {
  // Remove path traversal attempts and special characters
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '_')
    .substring(0, 255);
}

// Generic validation helper
export function validateInput<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: string[] } {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors = result.error.errors.map((e) => e.message);
  return { success: false, errors };
}
