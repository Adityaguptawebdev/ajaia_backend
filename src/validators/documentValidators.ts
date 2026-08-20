import { z } from 'zod';

export const createDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
});

export const updateDocumentSchema = z
  .object({
    title: z.string().trim().min(1, 'Title cannot be empty').max(200).optional(),
    content: z.unknown().optional(),
  })
  .refine((data) => data.title !== undefined || data.content !== undefined, {
    message: 'Provide a title or content to update',
  });

export const shareDocumentSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

export const importDocumentSchema = z.object({
  filename: z.string().trim().min(1),
  content: z.string().max(1_000_000, 'File is too large'),
});

export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
export type ShareDocumentInput = z.infer<typeof shareDocumentSchema>;
export type ImportDocumentInput = z.infer<typeof importDocumentSchema>;
