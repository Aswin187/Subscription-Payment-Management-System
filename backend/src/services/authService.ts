import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models';
import { BadRequestError } from '../utils/errors';

export class AuthService {
  /**
   * Validate user credentials and generate a JWT session token.
   */
  public static async login(email: string, password: string) {
    const user = await User.findOne({ where: { email } });
    if (!user) {
      throw new BadRequestError('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new BadRequestError('Invalid email or password');
    }

    if (user.status === 'INACTIVE') {
      throw new BadRequestError('User account is deactivated');
    }

    const jwtSecret = process.env.JWT_SECRET || 'fallback_secret_for_local_dev';
    const jwtExpires = process.env.JWT_EXPIRES_IN || '1d';

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      jwtSecret,
      { expiresIn: jwtExpires as any }
    );

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}
