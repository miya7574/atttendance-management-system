import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('reports API availability', () => {
    const result = new HealthController().getHealth();

    expect(result.status).toBe('ok');
    expect(new Date(result.timestamp).toString()).not.toBe('Invalid Date');
  });
});
