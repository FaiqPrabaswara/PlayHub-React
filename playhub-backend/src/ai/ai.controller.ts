import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AiService } from './ai.service';
import { ParseGameDto } from './dto/parse-game.dto';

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
