import { Response } from 'express';

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: unknown;
}

export function sendSuccess<T>(res: Response, status: number, message: string, data?: T): Response<ApiResponse<T>> {
  return res.status(status).json({ success: true, message, data });
}

export function sendError(res: Response, status: number, message: string, errors?: unknown): Response<ApiResponse> {
  return res.status(status).json({ success: false, message, errors });
}
