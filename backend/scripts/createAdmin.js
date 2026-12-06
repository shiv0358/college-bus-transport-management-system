import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = 'admin@college.com';
    const password = 'Admin@12345';

    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      console.log('Admin account already exists');
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      name: 'College Admin',
      email,
      password: hashedPassword,
      role: 'admin',
      isActive: true,
    });

    console.log('Admin account created successfully');
    console.log('Email:', email);
    console.log('Password:', password);

  } catch (error) {
    console.error('Admin creation failed:', error);
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();