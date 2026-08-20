import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { signToken } from '../utils/jwt';

export async function createTestUser(email: string, name = 'Test User') {
  const passwordHash = await bcrypt.hash('Test@123', 4);
  const user = await User.create({ name, email, passwordHash });
  const token = signToken({ userId: String(user._id) });
  return { user, token };
}
