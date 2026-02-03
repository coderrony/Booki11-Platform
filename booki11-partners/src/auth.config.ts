export const runtime = 'nodejs';

import Credentials from 'next-auth/providers/credentials';
import { LoginSchema } from './schemas/auth';
import { getUserByEmail } from './query/user';
import bcrypt from 'bcryptjs';
import edgeLogger from './utils/edge-logger';

const authConfig = {
  providers: [
    Credentials({
      async authorize(credentials) {
        const validatedFields = LoginSchema.safeParse(credentials);

        if (validatedFields.success) {
          const { email, password } = validatedFields.data;

          const user = await getUserByEmail(email);

          if (!user || !user.password) {
            edgeLogger.warn(`Login attempt failed - user not found: ${email}`);
            return null;
          }

          // Check if email is verified
          if (!user.emailVerified) {
            edgeLogger.warn(`Login attempt failed - email not verified: ${email}`);
            throw new Error('Email not verified. Please check your email for OTP verification.');
          }

          // Check user status - only approved users can login
          if (user.status === 'PENDING') {
            edgeLogger.warn(`Login attempt failed - account pending approval: ${email}`);
            throw new Error('Your account verification is in progress. Please wait 24 hours for our team to review and approve your information. Your account will be activated within the specified timeframe.');
          }

          if (user.status === 'RESTRICTED') {
            edgeLogger.warn(`Login attempt failed - account restricted: ${email}`);
            throw new Error('Your account has been restricted due to policy violations. Please contact our support team immediately for assistance and account restoration.');
          }

          const passwordsMatch = await bcrypt.compare(password, user.password);

          if (passwordsMatch) {
            edgeLogger.info(`Successful login for user: ${email} with status: ${user.status}`);
            return {
              id: user.id,
              name: user.name,
              email: user.email,
              image: user.image,
              role: user.role,
              status: user.status,
            };
          } else {
            edgeLogger.warn(`Login attempt failed - invalid password: ${email}`);
          }
        }

        return null;
      },
    }),
  ],
};

export default authConfig;
