import { env } from '../config/env.js';

export const getHealth = (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: 'narriva-api',
      environment: env.nodeEnv,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      geminiConfigured: env.isGeminiConfigured,
    },
  });
};
