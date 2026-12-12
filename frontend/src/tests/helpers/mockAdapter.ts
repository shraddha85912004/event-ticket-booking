import { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '../../api/client';

/** Replaces the Axios network adapter so interceptors run without real HTTP requests. */
export function mockApiResponse(status: number, data: unknown = {}) {
  const requests: InternalAxiosRequestConfig[] = [];

  apiClient.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    requests.push(config);
    const response: AxiosResponse = { data, status, statusText: String(status), headers: {}, config };
    if (status >= 400) {
      throw new AxiosError(
        `Request failed with status code ${status}`,
        'ERR_BAD_REQUEST',
        config,
        null,
        response,
      );
    }
    return response;
  };

  return { requests };
}
