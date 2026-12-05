import { TEST_DATABASE_URL } from './test-database';

process.env.DATABASE_URL = TEST_DATABASE_URL;
// Tests run in demo mode whatever apps/api/.env says (it is `firebase` since slice 8e);
// the sign-in tests switch to firebase mode by overriding the AUTH_MODE provider.
process.env.AUTH_MODE = 'demo';
