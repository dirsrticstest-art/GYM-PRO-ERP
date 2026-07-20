import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { prisma } from "../config/database";
import { config } from "../config";
import { AppError } from "../utils/AppError";
import { JwtPayload } from "../middlewares/auth";

export class AuthService {
  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role?: string;
    branchId?: string;
  }) {
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new AppError("Email already registered", 400);
    }
    if (data.password.length < 6) {
      throw new AppError("Password must be at least 6 characters", 400);
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);
    const user = await prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        role: data.role || "STAFF",
        branchId: data.branchId,
      },
    });

    const tokens = this.generateTokens(user.id, user.role);
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        phone: user.phone,
      },
      ...tokens,
    };
  }

  async login(email: string, password: string, ipAddress?: string, userAgent?: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      await prisma.loginAttempt.create({ data: { email, success: false, failReason: "User not found", ipAddress, userAgent } });
      throw new AppError("Invalid credentials", 401);
    }
    if (!user.isActive) {
      await prisma.loginAttempt.create({ data: { email, userId: user.id, success: false, failReason: "Account deactivated", ipAddress, userAgent } });
      throw new AppError("Account is deactivated. Contact administrator.", 401);
    }

    const recentFails = await prisma.loginAttempt.count({ where: { email, success: false, createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) } } });
    if (recentFails >= 5) {
      throw new AppError("Account temporarily locked. Try again in 15 minutes.", 429);
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      await prisma.loginAttempt.create({ data: { email, userId: user.id, success: false, failReason: "Invalid password", ipAddress, userAgent } });
      throw new AppError("Invalid credentials", 401);
    }

    await prisma.loginAttempt.create({ data: { email, userId: user.id, success: true, ipAddress, userAgent } });

    const tokens = this.generateTokens(user.id, user.role);
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken, lastLogin: new Date() },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
      },
      ...tokens,
    };
  }

  async refreshToken(token: string) {
    try {
      const decoded = jwt.verify(token, config.jwt.refreshSecret) as JwtPayload;
      const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

      if (!user || !user.isActive) {
        throw new AppError("User not found or inactive", 401);
      }
      if (user.refreshToken !== token) {
        throw new AppError("Refresh token has been revoked", 401);
      }

      const tokens = this.generateTokens(user.id, user.role);
      await prisma.user.update({
        where: { id: user.id },
        data: { refreshToken: tokens.refreshToken },
      });

      return { ...tokens };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError("Invalid or expired refresh token", 401);
    }
  }

  async logout(userId: string) {
    await prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });
  }

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        phone: true,
        avatar: true,
        isActive: true,
        lastLogin: true,
        createdAt: true,
        branchId: true,
      },
    });

    if (!user) {
      throw new AppError("User not found", 404);
    }

    return user;
  }

  async updateProfile(
    userId: string,
    data: { firstName?: string; lastName?: string; phone?: string; avatar?: string },
  ) {
    const user = await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        phone: true,
        avatar: true,
      },
    });
    return user;
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
      throw new AppError("Current password is incorrect", 400);
    }

    if (newPassword.length < 6) {
      throw new AppError("New password must be at least 6 characters", 400);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword, refreshToken: null },
    });

    return { message: "Password changed successfully. Please log in again." };
  }

  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return { message: "If the email exists, a reset link has been sent." };
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenHash = await bcrypt.hash(resetToken, 10);
    const resetExpires = new Date(Date.now() + 3600000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        refreshToken: resetTokenHash,
        lastLogin: resetExpires,
      },
    });

    return {
      message: "If the email exists, a reset link has been sent.",
      resetToken,
    };
  }

  async resetPassword(email: string, token: string, newPassword: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.refreshToken || !user.lastLogin) {
      throw new AppError("Invalid or expired reset token", 400);
    }

    if (new Date() > user.lastLogin) {
      throw new AppError("Reset token has expired", 400);
    }

    const isValid = await bcrypt.compare(token, user.refreshToken);
    if (!isValid) {
      throw new AppError("Invalid reset token", 400);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        refreshToken: null,
        lastLogin: null,
      },
    });

    return { message: "Password reset successful. You can now log in." };
  }

  private generateTokens(userId: string, role: string) {
    const accessToken = jwt.sign({ userId, role } as JwtPayload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn as any,
    });

    const refreshToken = jwt.sign({ userId, role } as JwtPayload, config.jwt.refreshSecret, {
      expiresIn: config.jwt.refreshExpiresIn as any,
    });

    return { accessToken, refreshToken };
  }
}
