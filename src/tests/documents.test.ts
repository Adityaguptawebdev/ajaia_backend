import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { createTestUser } from './helpers';

const app = createApp();

describe('Documents API', () => {
  it('allows an owner to create a document', async () => {
    const { token } = await createTestUser('owner@test.com');

    const res = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'My Doc' });

    expect(res.status).toBe(201);
    expect(res.body.document.title).toBe('My Doc');
    expect(res.body.document.role).toBe('owner');
  });

  it('allows an owner to share a document with another seeded user', async () => {
    const { token: ownerToken } = await createTestUser('owner2@test.com');
    const { user: otherUser } = await createTestUser('friend@test.com');

    const createRes = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Shared Doc' });

    const docId = createRes.body.document.id;

    const shareRes = await request(app)
      .post(`/api/documents/${docId}/share`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: 'friend@test.com' });

    expect(shareRes.status).toBe(200);
    expect(shareRes.body.document.sharedWith).toHaveLength(1);
    expect(shareRes.body.document.sharedWith[0].userId).toBe(String(otherUser._id));
  });

  it("blocks a user with no access from reading another user's private document", async () => {
    const { token: ownerToken } = await createTestUser('private-owner@test.com');
    const { token: strangerToken } = await createTestUser('stranger@test.com');

    const createRes = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Private Doc' });

    const docId = createRes.body.document.id;

    const res = await request(app)
      .get(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${strangerToken}`);

    expect(res.status).toBe(403);
  });

  it('blocks a shared editor from deleting or re-sharing a document', async () => {
    const { token: ownerToken } = await createTestUser('owner3@test.com');
    const { token: editorToken } = await createTestUser('editor3@test.com');

    const createRes = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Team Doc' });
    const docId = createRes.body.document.id;

    await request(app)
      .post(`/api/documents/${docId}/share`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: 'editor3@test.com' });

    const deleteRes = await request(app)
      .delete(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${editorToken}`);
    expect(deleteRes.status).toBe(403);

    const shareRes = await request(app)
      .post(`/api/documents/${docId}/share`)
      .set('Authorization', `Bearer ${editorToken}`)
      .send({ email: 'someone-else@test.com' });
    expect(shareRes.status).toBe(403);

    const editRes = await request(app)
      .put(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${editorToken}`)
      .send({ title: 'Renamed by editor' });
    expect(editRes.status).toBe(200);
  });

  it('rejects sharing with a nonexistent user and with yourself', async () => {
    const { token: ownerToken, user: owner } = await createTestUser('owner4@test.com');

    const createRes = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Doc' });
    const docId = createRes.body.document.id;

    const noUserRes = await request(app)
      .post(`/api/documents/${docId}/share`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: 'ghost@test.com' });
    expect(noUserRes.status).toBe(404);

    const selfShareRes = await request(app)
      .post(`/api/documents/${docId}/share`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: owner.email });
    expect(selfShareRes.status).toBe(400);
  });
});
