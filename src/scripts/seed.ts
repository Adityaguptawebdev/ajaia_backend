import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db';
import { User } from '../models/User';
import { DocumentModel } from '../models/Document';
import { emptyDoc } from '../utils/textToTiptap';
import mongoose from 'mongoose';

const SEED_USERS = [
  { name: 'Aditya Gupta', email: 'aditya@test.com', password: 'Test@123' },
  { name: 'Rahul Sharma', email: 'rahul@test.com', password: 'Test@123' },
];

function welcomeDoc(authorName: string) {
  return {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Project Requirements' }] },
      {
        type: 'paragraph',
        content: [{ type: 'text', text: `Drafted by ${authorName}. Edit this document to try out the editor.` }],
      },
      {
        type: 'bulletList',
        content: [
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Rich text editing' }] }] },
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Autosave' }] }] },
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Sharing' }] }] },
        ],
      },
    ],
  };
}

async function seed() {
  await connectDB();
  console.log('Connected to MongoDB for seeding');

  await User.deleteMany({});
  await DocumentModel.deleteMany({});

  const createdUsers = new Map<string, InstanceType<typeof User>>();
  for (const seedUser of SEED_USERS) {
    const passwordHash = await bcrypt.hash(seedUser.password, 10);
    const user = await User.create({ name: seedUser.name, email: seedUser.email, passwordHash });
    createdUsers.set(seedUser.email, user);
    console.log(`Seeded user: ${seedUser.email}`);
  }

  const aditya = createdUsers.get('aditya@test.com')!;
  const rahul = createdUsers.get('rahul@test.com')!;

  await DocumentModel.create({
    title: 'Project Requirements',
    content: welcomeDoc('Aditya'),
    ownerId: aditya._id,
    sharedWith: [{ userId: rahul._id, permission: 'editor' }],
  });

  await DocumentModel.create({
    title: 'Untitled Document',
    content: emptyDoc(),
    ownerId: aditya._id,
    sharedWith: [],
  });

  console.log('Seed complete. Documents created and one shared with rahul@test.com.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
