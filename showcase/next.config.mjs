import { resolve } from 'node:path';

const config = {
  output: 'export',
  basePath: '/AEO_agent',
  trailingSlash: true,
  turbopack: { root: resolve(import.meta.dirname, '..') },
  env: { NEXT_PUBLIC_DEMO_ONLY: '1' },
};

export default config;
