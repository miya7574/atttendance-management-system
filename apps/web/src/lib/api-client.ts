import axios from 'axios';
import { appEnv } from './app-env';

export const apiClient = axios.create({
  baseURL: appEnv.VITE_API_URL ?? 'http://localhost:3000/api/v1',
  headers: { Accept: 'application/json' },
});

export function setAccessToken(accessToken: string | null): void {
  if (accessToken === null) {
    delete apiClient.defaults.headers.common.Authorization;
    return;
  }

  apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
}
