declare module 'axios' {
  interface AxiosRequestConfig {
    /** Skip the bearer token and the 401 refresh/retry flow. */
    skipAuth?: boolean;
    /** Internal marker set when a request has already been retried. */
    _retry?: boolean;
  }
}

export {};
