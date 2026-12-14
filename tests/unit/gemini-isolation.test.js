import { expect, it, vi } from 'vitest';

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    constructor({ apiKey }) {
      this.models = { generateContent: async () => ({ text: apiKey }) };
    }
  },
}));

it('keeps both Gemini requests scoped to each concurrent audit', async () => {
  vi.stubEnv('GEMINI_API_KEY', 'server');
  try {
    const { generateContent, generateGroundedSearch, withGeminiApiKey } = await import('@/lib/gemini');
    async function run() {
      await Promise.resolve();
      return [await generateContent('content'), (await generateGroundedSearch('search')).text];
    }
    const keys = await Promise.all([withGeminiApiKey('a', run), withGeminiApiKey('b', run), run()]);
    expect(keys).toEqual([['a', 'a'], ['b', 'b'], ['server', 'server']]);
  } finally {
    vi.unstubAllEnvs();
  }
});
