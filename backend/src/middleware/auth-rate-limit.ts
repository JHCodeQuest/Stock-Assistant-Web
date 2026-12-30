import { rateLimit, MemoryStore } from 'express-rate-limit';

export const loginStore = new MemoryStore();
export const registrationStore = new MemoryStore();
export const uploadStore = new MemoryStore();
export const apiStore = new MemoryStore();

const options = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: 'draft-7' as const,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Try again in 15 minutes.' },
};

export const loginLimiter = rateLimit({ ...options, limit: 10, store: loginStore });
export const registrationLimiter = rateLimit({ ...options, limit: 5, store: registrationStore });
export const uploadLimiter = rateLimit({
  ...options,
  limit: 20,
  store: uploadStore,
  message: { error: 'Too many uploads. Try again in 15 minutes.' },
});
export const apiLimiter = rateLimit({
  ...options,
  limit: 200,
  store: apiStore,
  message: { error: 'Too many requests. Try again in 15 minutes.' },
});

export const resetRateLimitStores = async () => {
  await Promise.all([
    loginStore.resetAll(),
    registrationStore.resetAll(),
    uploadStore.resetAll(),
    apiStore.resetAll(),
  ]);
};
