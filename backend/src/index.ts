import { app } from './app';
import { connectWithRetry, startHistoryCleanupScheduler } from './config/database';
import { getJwtSecret } from './config/jwt';

// Fail fast on startup if JWT configuration is missing or weak.
getJwtSecret();

const PORT = process.env.PORT || 5000;

// Listen first so the API can report database readiness while connections retry.
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
connectWithRetry();
startHistoryCleanupScheduler();

export { app };
