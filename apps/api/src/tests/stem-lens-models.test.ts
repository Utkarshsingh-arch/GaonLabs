import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const AI_ENV_KEYS = [
  'API_KEY',
  'MODEL_NAME',
  'CHAT_MODEL_NAME',
  'IMAGE_MODEL_NAME',
  'AI_BASE_URL',
] as const;

type AiEnvKey = (typeof AI_ENV_KEYS)[number];

describe('StemLensService model selection', () => {
  const originalEnv: Partial<Record<AiEnvKey, string | undefined>> = {};

  beforeEach(() => {
    for (const key of AI_ENV_KEYS) {
      originalEnv[key] = process.env[key];
    }
  });

  afterEach(() => {
    for (const key of AI_ENV_KEYS) {
      const prev = originalEnv[key];
      if (prev === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = prev;
      }
    }
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function loadService(overrides: Partial<Record<AiEnvKey, string>>) {
    for (const key of AI_ENV_KEYS) {
      process.env[key] = overrides[key] ?? '';
    }
    vi.resetModules();
    const [{ StemLensService }] = await Promise.all([
      import('../modules/stem-lens/stem-lens.service'),
    ]);
    return new StemLensService();
  }

  it('falls back to gpt-4o-mini for chat when MODEL_NAME is an image-only OpenAI model', async () => {
    const service = await loadService({
      API_KEY: 'sk-test-openai',
      MODEL_NAME: 'gpt-image-2.6-flare',
      AI_BASE_URL: 'https://api.openai.com/v1',
    });

    expect(service.getImageModel()).toBe('gpt-image-2.6-flare');
    expect(service.getChatModel()).toBe('gpt-4o-mini');
  });

  it('falls back to gpt-image-1 for images when MODEL_NAME is an OpenAI chat model', async () => {
    const service = await loadService({
      API_KEY: 'sk-test-openai',
      MODEL_NAME: 'gpt-4o-mini',
      AI_BASE_URL: 'https://api.openai.com/v1',
    });

    expect(service.getChatModel()).toBe('gpt-4o-mini');
    expect(service.getImageModel()).toBe('gpt-image-1');
  });

  it('uses explicit CHAT_MODEL_NAME and IMAGE_MODEL_NAME overrides when set', async () => {
    const service = await loadService({
      API_KEY: 'sk-test-openai',
      MODEL_NAME: 'gpt-image-2.6-flare',
      CHAT_MODEL_NAME: 'gpt-4.1-mini',
      IMAGE_MODEL_NAME: 'dall-e-3',
      AI_BASE_URL: 'https://api.openai.com/v1',
    });

    expect(service.getChatModel()).toBe('gpt-4.1-mini');
    expect(service.getImageModel()).toBe('dall-e-3');
  });

  it('selects vendor-appropriate chat and image fallbacks for xAI, Gemini, and Groq', async () => {
    const xaiFromImage = await loadService({
      API_KEY: 'xai-test',
      MODEL_NAME: 'grok-imagine-image',
      AI_BASE_URL: 'https://api.x.ai/v1',
    });
    expect(xaiFromImage.getImageModel()).toBe('grok-imagine-image');
    expect(xaiFromImage.getChatModel()).toBe('grok-4.20-0309-non-reasoning');

    const xaiFromChat = await loadService({
      API_KEY: 'xai-test',
      MODEL_NAME: 'grok-4.20-0309-non-reasoning',
      AI_BASE_URL: 'https://api.x.ai/v1',
    });
    expect(xaiFromChat.getChatModel()).toBe('grok-4.20-0309-non-reasoning');
    expect(xaiFromChat.getImageModel()).toBe('grok-imagine-image');

    const geminiFromImage = await loadService({
      API_KEY: 'AIza-test',
      MODEL_NAME: 'imagen-3.0-generate-002',
      AI_BASE_URL: 'https://generativelanguage.googleapis.com/v1beta/openai',
    });
    expect(geminiFromImage.getImageModel()).toBe('imagen-3.0-generate-002');
    expect(geminiFromImage.getChatModel()).toBe('gemini-2.5-flash');

    const geminiFromChat = await loadService({
      API_KEY: 'AIza-test',
      MODEL_NAME: 'gemini-2.5-flash',
      AI_BASE_URL: 'https://generativelanguage.googleapis.com/v1beta/openai',
    });
    expect(geminiFromChat.getChatModel()).toBe('gemini-2.5-flash');
    expect(geminiFromChat.getImageModel()).toBe('imagen-3.0-generate-002');

    const groqFromImage = await loadService({
      API_KEY: 'gsk_test',
      MODEL_NAME: 'dall-e-3',
      AI_BASE_URL: 'https://api.groq.com/openai/v1',
    });
    expect(groqFromImage.getChatModel()).toBe('llama-3.3-70b-versatile');
  });

  it('infers base URL without recursion when AI_BASE_URL is omitted and MODEL_NAME is image-only', async () => {
    const service = await loadService({
      API_KEY: 'sk-test',
      MODEL_NAME: 'grok-imagine-image',
      AI_BASE_URL: '',
    });

    expect(service.getImageModel()).toBe('grok-imagine-image');
    expect(service.getChatModel()).toBe('grok-4.20-0309-non-reasoning');
  });

  it('sends the resolved image model when generating an image', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [{ url: 'https://example.com/diagram.png' }] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const service = await loadService({
      API_KEY: 'sk-test-openai',
      MODEL_NAME: 'gpt-4o-mini',
      AI_BASE_URL: 'https://api.openai.com/v1',
    });

    const result = await service.generateImage('Labeled water cycle diagram');

    expect(result.model).toBe('gpt-image-1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.openai.com/v1/images/generations');
    expect(JSON.parse(String(init.body)).model).toBe('gpt-image-1');
  });
});
