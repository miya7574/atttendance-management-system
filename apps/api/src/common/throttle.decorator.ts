import { Throttle } from '@nestjs/throttler';

/** Lower burst limit for state-changing endpoints. */
export const WriteThrottle = Throttle({ default: { limit: 20, ttl: 60_000 } });
