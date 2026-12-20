import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AiService } from '../src/ai/ai.service.js';
import { AppModule } from './../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('menolak GET /games tanpa JWT', () => {
    return request(app.getHttpServer()).get('/games').expect(401);
  });

  it('menolak permintaan AI tanpa JWT sebelum memanggil AiService', async () => {
    const parseGame = jest.spyOn(app.get(AiService), 'parseGame').mockResolvedValue({
      nama: '', genre: '', platform: '', developer: '', tahunRilis: null, sudahDimainkan: false,
    });
    await request(app.getHttpServer())
      .post('/ai/parse-game')
      .send({ text: 'Game contoh' })
      .expect(401);
    expect(parseGame).not.toHaveBeenCalled();
  });

  afterEach(async () => {
    await app.close();
  });
});
