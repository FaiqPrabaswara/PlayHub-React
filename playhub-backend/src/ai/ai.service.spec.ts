import { jest } from '@jest/globals';
import { BadGatewayException, GatewayTimeoutException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiService, normalize } from './ai.service.js';

const draft = {
  nama: 'Hades', genre: 'Roguelike', platform: 'PC', developer: 'Supergiant Games',
  tahunRilis: 2020, sudahDimainkan: true,
};
const empty = { nama: '', genre: '', platform: '', developer: '', tahunRilis: null, sudahDimainkan: false };

describe('normalize', () => {
  it('merapikan teks dan hanya mengambil enam kolom game', () => {
    expect(normalize(JSON.stringify({ ...draft, nama: ' Hades ', id: 42 }))).toEqual(draft);
  });
  it('menandai semua kolom yang hilang', () => {
    expect(normalize('{}')).toEqual(empty);
  });
  it('menolak tipe salah dan nama terlalu pendek', () => {
    expect(normalize(JSON.stringify({
      nama: ' Ab ', genre: null, platform: 4, developer: [], tahunRilis: '2020', sudahDimainkan: 'true',
    }))).toEqual(empty);
  });
  it.each([1949, 2020.5, 2147483648])('mengosongkan tahun di luar rentang atau pecahan (%s)', tahunRilis => {
    expect(normalize(JSON.stringify({ tahunRilis })).tahunRilis).toBeNull();
  });
  it.each(['bukan JSON', 'null', '[]', undefined])('menolak respons yang bukan objek JSON (%s)', value => {
    expect(() => normalize(value)).toThrow(BadGatewayException);
  });
});

describe('AiService (mock Groq)', () => {
  let ai: AiService;
  let config: ConfigService;
  let call: jest.SpiedFunction<typeof fetch>;
  beforeEach(() => {
    config = new ConfigService({ AI_API_KEY: 'fixture', AI_MODEL: 'fixture',
      AI_API_URL: 'https://api.groq.com/openai/v1/chat/completions' });
    ai = new AiService(config);
    call = jest.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ choices: [
      { message: { content: JSON.stringify(draft) } },
    ] }));
  });
  afterEach(() => jest.restoreAllMocks());

  it('mengembalikan draf hasil normalisasi', async () => {
    await expect(ai.parseGame('Hades')).resolves.toEqual(draft);
  });
  it('menolak konfigurasi kosong sebelum fetch', async () => {
    jest.spyOn(config, 'get').mockReturnValue('');
    await expect(ai.parseGame('Hades')).rejects.toThrow(ServiceUnavailableException);
    expect(call).not.toHaveBeenCalled();
  });
  it.each([[401, 503], [403, 503], [429, 429], [500, 502]])('memetakan HTTP %s ke %s', async (upstream, local) => {
    call.mockResolvedValue(new Response('detail internal', { status: upstream }));
    await expect(ai.parseGame('Hades')).rejects.toMatchObject({ status: local });
  });
  it('menangani provider yang tidak terhubung', async () => {
    call.mockRejectedValue(new TypeError('fetch failed'));
    await expect(ai.parseGame('Hades')).rejects.toThrow(ServiceUnavailableException);
  });
  it('menangani timeout', async () => {
    jest.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort());
    call.mockRejectedValue(new Error());
    await expect(ai.parseGame('Hades')).rejects.toThrow(GatewayTimeoutException);
  });
  it('menolak respons provider yang rusak', async () => {
    call.mockResolvedValue(new Response('jawaban rusak'));
    await expect(ai.parseGame('Hades')).rejects.toThrow(BadGatewayException);
  });
  it('membatasi kuota bersama dan memulihkannya setelah satu menit', async () => {
    const clock = jest.spyOn(Date, 'now').mockReturnValue(1000);
    call.mockImplementation(async () => Response.json({ choices: [{ message: { content: '{}' } }] }));
    await Promise.all(Array.from({ length: 10 }, () => ai.parseGame('Hades')));
    await expect(ai.parseGame('Hades')).rejects.toMatchObject({ status: 429 });
    expect(call).toHaveBeenCalledTimes(10);
    clock.mockReturnValue(61000);
    await expect(ai.parseGame('Hades')).resolves.toEqual(empty);
  });
});
