import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import { AiService } from './ai.service.js';
import { ParseGameDto } from './dto/parse-game.dto.js';

@Controller('ai')
@UseGuards(AuthGuard)
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('parse-game')
  @HttpCode(200)
  parseGame(@Body() dto: ParseGameDto) {
    return this.ai.parseGame(dto.text.trim());
  }
}
