import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Admin and user login
export async function login(request, response) {
  try {
    const { email, password } = request.body;

    // Validate input
    if (!email || !password) {
      return response.status(400).json({
        message: 'Email and password are required',
      });
    }

    // Find user and include the hidden password field
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select('+password');

    if (!user) {
      return response.status(401).json({
        message: 'Invalid email or password',
      });
    }

    // Check account status
    if (!user.isActive) {
      return response.status(403).json({
        message: 'Your account is inactive',
      });
    }

    // Verify password
    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return response.status(401).json({
        message: 'Invalid email or password',
      });
    }

    // Check JWT secret
    if (!process.env.JWT_SECRET) {
      return response.status(500).json({
        message: 'JWT secret is not configured',
      });
    }

    // Generate token
    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return response.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {
    console.error('Login error:', error);

    return response.status(500).json({
      message: 'Unable to login',
    });
  }
}
