import { Request, Response } from "express";
import { AuthService } from "../services/authService";
import { asyncHandler } from "../utils/asyncHandler";

const authService = new AuthService();

export class AuthController {
  public register = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    res.status(201).json({ success: true, ...result });
  });

  public login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ success: false, message: "Email and password are required" });
      return;
    }
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.headers["user-agent"];
    const result = await authService.login(email, password, ipAddress, userAgent);
    res.json({ success: true, ...result });
  });

  public refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      res.status(400).json({ success: false, message: "Refresh token is required" });
      return;
    }
    const result = await authService.refreshToken(refreshToken);
    res.json({ success: true, ...result });
  });

  public logout = asyncHandler(async (req: Request, res: Response) => {
    if (req.user) {
      await authService.logout(req.user.userId);
    }
    res.json({ success: true, message: "Logged out successfully" });
  });

  public getMe = asyncHandler(async (req: Request, res: Response) => {
    const user = await authService.getMe(req.user!.userId);
    res.json({ success: true, data: user });
  });

  public updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const { firstName, lastName, phone, avatar } = req.body;
    const user = await authService.updateProfile(req.user!.userId, {
      firstName,
      lastName,
      phone,
      avatar,
    });
    res.json({ success: true, data: user });
  });

  public changePassword = asyncHandler(async (req: Request, res: Response) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      res.status(400).json({ success: false, message: "Current and new password are required" });
      return;
    }
    const result = await authService.changePassword(req.user!.userId, currentPassword, newPassword);
    res.json({ success: true, ...result });
  });

  public forgotPassword = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ success: false, message: "Email is required" });
      return;
    }
    const result = await authService.forgotPassword(email);
    res.json({ success: true, ...result });
  });

  public resetPassword = asyncHandler(async (req: Request, res: Response) => {
    const { email, token, newPassword } = req.body;
    if (!email || !token || !newPassword) {
      res.status(400).json({ success: false, message: "Email, token, and new password are required" });
      return;
    }
    const result = await authService.resetPassword(email, token, newPassword);
    res.json({ success: true, ...result });
  });
}
