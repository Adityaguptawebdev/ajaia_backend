import { Request, Response } from 'express';
import { HydratedDocument, Types } from 'mongoose';
import { DocumentModel, IDocument } from '../models/Document';
import { User } from '../models/User';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { assertOwner, getDocumentForUser } from '../services/documentAccess';
import {
  createDocumentSchema,
  importDocumentSchema,
  shareDocumentSchema,
  updateDocumentSchema,
} from '../validators/documentValidators';
import { emptyDoc, markdownToTiptap, plainTextToTiptap } from '../utils/textToTiptap';

const MAX_IMPORT_CHARS = 500_000;

function serializeDocument(doc: HydratedDocument<IDocument>, viewerId: Types.ObjectId) {
  const isOwner = doc.ownerId.equals(viewerId);
  return {
    id: String(doc._id),
    title: doc.title,
    content: doc.content,
    ownerId: String(doc.ownerId),
    sharedWith: doc.sharedWith.map((entry) => ({
      userId: String(entry.userId),
      permission: entry.permission,
    })),
    role: isOwner ? 'owner' : 'editor',
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

// Used for single-document responses, where the UI needs to display who owns
// and who has access to the document (e.g. the share panel).
async function serializeDocumentWithNames(doc: HydratedDocument<IDocument>, viewerId: Types.ObjectId) {
  const base = serializeDocument(doc, viewerId);
  const peopleIds = [String(doc.ownerId), ...doc.sharedWith.map((entry) => String(entry.userId))];
  const people = await User.find({ _id: { $in: peopleIds } }).select('name email');
  const personById = new Map(people.map((person) => [String(person._id), person]));

  return {
    ...base,
    ownerName: personById.get(String(doc.ownerId))?.name ?? 'Unknown',
    sharedWith: base.sharedWith.map((entry) => ({
      ...entry,
      name: personById.get(entry.userId)?.name ?? 'Unknown',
      email: personById.get(entry.userId)?.email ?? '',
    })),
  };
}

export const listDocuments = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;

  const [owned, shared] = await Promise.all([
    DocumentModel.find({ ownerId: userId }).sort({ updatedAt: -1 }),
    DocumentModel.find({ 'sharedWith.userId': userId }).sort({ updatedAt: -1 }),
  ]);

  const ownerIds = [...new Set(shared.map((doc) => String(doc.ownerId)))];
  const owners = await User.find({ _id: { $in: ownerIds } }).select('name email');
  const ownerNameById = new Map(owners.map((owner) => [String(owner._id), owner.name]));

  res.status(200).json({
    owned: owned.map((doc) => serializeDocument(doc, userId)),
    shared: shared.map((doc) => ({
      ...serializeDocument(doc, userId),
      ownerName: ownerNameById.get(String(doc.ownerId)) ?? 'Unknown',
    })),
  });
});

export const createDocument = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { title } = createDocumentSchema.parse(req.body ?? {});

  const doc = await DocumentModel.create({
    title: title || 'Untitled Document',
    content: emptyDoc(),
    ownerId: userId,
    sharedWith: [],
  });

  res.status(201).json({ document: serializeDocument(doc, userId) });
});

export const getDocument = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { document } = await getDocumentForUser(req.params.id, userId);
  res.status(200).json({ document: await serializeDocumentWithNames(document, userId) });
});

export const updateDocument = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const updates = updateDocumentSchema.parse(req.body);
  const { document } = await getDocumentForUser(req.params.id, userId);

  if (updates.title !== undefined) document.title = updates.title;
  if (updates.content !== undefined) document.content = updates.content;

  await document.save();
  res.status(200).json({ document: await serializeDocumentWithNames(document, userId) });
});

export const deleteDocument = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { document, role } = await getDocumentForUser(req.params.id, userId);
  assertOwner(role);

  await document.deleteOne();
  res.status(200).json({ success: true });
});

export const shareDocument = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { email } = shareDocumentSchema.parse(req.body);
  const { document, role } = await getDocumentForUser(req.params.id, userId);
  assertOwner(role);

  const targetUser = await User.findOne({ email });
  if (!targetUser) {
    throw ApiError.notFound('No user found with that email');
  }

  if (targetUser._id.equals(userId)) {
    throw ApiError.badRequest('You cannot share a document with yourself');
  }

  const alreadyShared = document.sharedWith.some((entry) => entry.userId.equals(targetUser._id));
  if (alreadyShared) {
    throw ApiError.conflict('This document is already shared with that user');
  }

  document.sharedWith.push({ userId: targetUser._id, permission: 'editor' });
  await document.save();

  res.status(200).json({ document: await serializeDocumentWithNames(document, userId) });
});

export const importDocument = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId!;
  const { filename, content } = importDocumentSchema.parse(req.body);

  const trimmed = content.trim();
  if (trimmed.length === 0) {
    throw ApiError.badRequest('The uploaded file is empty');
  }
  if (content.length > MAX_IMPORT_CHARS) {
    throw ApiError.badRequest('File is too large to import');
  }

  const extension = filename.toLowerCase().split('.').pop();
  if (extension !== 'txt' && extension !== 'md') {
    throw ApiError.badRequest('Unsupported file type. Please upload a .txt or .md file.');
  }

  const title = filename.replace(/\.(txt|md)$/i, '').trim() || 'Imported Document';
  const tiptapContent = extension === 'md' ? markdownToTiptap(content) : plainTextToTiptap(content);

  const doc = await DocumentModel.create({
    title,
    content: tiptapContent,
    ownerId: userId,
    sharedWith: [],
  });

  res.status(201).json({ document: serializeDocument(doc, userId) });
});
