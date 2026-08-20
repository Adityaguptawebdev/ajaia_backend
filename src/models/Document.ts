import { Schema, model, Types } from 'mongoose';

export type SharePermission = 'editor';

export interface ISharedUser {
  userId: Types.ObjectId;
  permission: SharePermission;
}

export interface IDocument {
  _id: Types.ObjectId;
  title: string;
  content: unknown;
  ownerId: Types.ObjectId;
  sharedWith: ISharedUser[];
  createdAt: Date;
  updatedAt: Date;
}

const sharedUserSchema = new Schema<ISharedUser>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    permission: { type: String, enum: ['editor'], default: 'editor', required: true },
  },
  { _id: false },
);

const documentSchema = new Schema<IDocument>(
  {
    title: { type: String, required: true, trim: true, default: 'Untitled Document' },
    content: { type: Schema.Types.Mixed, default: null },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sharedWith: { type: [sharedUserSchema], default: [] },
  },
  { timestamps: true },
);

documentSchema.index({ ownerId: 1, updatedAt: -1 });
documentSchema.index({ 'sharedWith.userId': 1 });

export const DocumentModel = model<IDocument>('Document', documentSchema);
