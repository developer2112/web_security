import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import connectDB from '../config/database.js';
import logger from '../utils/logger.js';

const seedUsers = [
  { email: 'admin@securevision.ai', password: 'Admin@123456', firstName: 'Super', lastName: 'Admin', role: 'super_admin' },
  { email: 'secadmin@securevision.ai', password: 'SecAdmin@123', firstName: 'Security', lastName: 'Admin', role: 'security_admin' },
  { email: 'analyst@securevision.ai', password: 'Analyst@123', firstName: 'Security', lastName: 'Analyst', role: 'security_analyst' },
  { email: 'auditor@securevision.ai', password: 'Auditor@123', firstName: 'Compliance', lastName: 'Auditor', role: 'auditor' },
  { email: 'user@securevision.ai', password: 'User@123456', firstName: 'Demo', lastName: 'User', role: 'user' },
];

const seed = async () => {
  await connectDB();

  for (const u of seedUsers) {
    const exists = await User.findOne({ email: u.email });
    if (!exists) {
      const hashed = await bcrypt.hash(u.password, 12);
      await User.create({ ...u, password: hashed, isEmailVerified: true });
      logger.info(`Created user: ${u.email}`);
    }
  }

  logger.info('Seed completed');
  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  logger.error(err);
  process.exit(1);
});
