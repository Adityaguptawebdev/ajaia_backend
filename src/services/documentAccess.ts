import { HydratedDocument, Types } from 'mongoose';
import { DocumentModel, IDocument } from '../models/Document';
import { ApiError } from '../utils/ApiError';

export type AccessRole = 'owner' | 'editor';

export interface DocumentWithRole {
  document: HydratedDocument<IDocument>;
  role: AccessRole;
}

/**
 * Central place for document authorization. Every route that touches a
 * document must go through this so owner/editor rules can't drift apart
 * between controllers.
 */
export async function getDocumentForUser(
  documentId: string,
  userId: Types.ObjectId,
): Promise<DocumentWithRole> {
  if (!Types.ObjectId.isValid(documentId)) {
    throw ApiError.badRequest('Invalid document id');
  }

  const document = await DocumentModel.findById(documentId);
  if (!document) {
    throw ApiError.notFound('Document not found');
  }

  if (document.ownerId.equals(userId)) {
    return { document, role: 'owner' };
  }

  const shared = document.sharedWith.find((entry) => entry.userId.equals(userId));
  if (shared) {
    return { document, role: 'editor' };
  }

  throw ApiError.forbidden('You do not have access to this document');
}

export function assertOwner(role: AccessRole) {
  if (role !== 'owner') {
    throw ApiError.forbidden('Only the document owner can perform this action');
  }
}
