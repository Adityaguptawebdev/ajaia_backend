import { describe, it, expect } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../app';
import { User } from '../models/User';

const app = createApp();

describe('Auth API', () => {
  it('logs in a seeded user with correct credentials', async () => {
    const passwordHash = await bcrypt.hash('Test@123', 4);
    await User.create({ name: 'Login User', email: 'login@test.com', passwordHash });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@test.com', password: 'Test@123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('login@test.com');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rejects an invalid password', async () => {
    const passwordHash = await bcrypt.hash('Test@123', 4);
    await User.create({ name: 'Login User', email: 'bad-login@test.com', passwordHash });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bad-login@test.com', password: 'wrong-password' });

    expect(res.status).toBe(401);
  });
});
