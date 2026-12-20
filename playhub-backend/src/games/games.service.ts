import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateGameDto } from './dto/create-game.dto.js';
import { UpdateGameDto } from './dto/update-game.dto.js';

@Injectable()
export class GamesService {
  constructor(private readonly prisma: PrismaService) {}

  // Menampilkan semua game
  findAll() {
    return this.prisma.game.findMany();
  }

  // Menampilkan game berdasarkan ID
  async findOne(id: number) {
    const game = await this.prisma.game.findUnique({
      where: { id },
    });

    if (!game) {
      throw new NotFoundException('Game tidak ditemukan');
    }

    return game;
  }

  // Menambahkan game
  async create(data: CreateGameDto) {
    const cekGame = await this.prisma.game.findUnique({
      where: { nama: data.nama },
    });

    if (cekGame) {
      throw new ConflictException('Nama game sudah ada');
    }

    try {
      return await this.prisma.game.create({
        data: data,
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Nama game sudah ada');
      }

      throw error;
    }
  }

  // Mengubah game
  async update(id: number, data: UpdateGameDto) {
    await this.findOne(id);

    try {
      return await this.prisma.game.update({
        where: { id },
        data: data,
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error
      ) {
        if (error.code === 'P2002') {
          throw new ConflictException('Nama game sudah ada');
        }

        if (error.code === 'P2025') {
          throw new NotFoundException('Game tidak ditemukan');
        }
      }

      throw error;
    }
  }

  // Menghapus game
  async remove(id: number) {
    await this.findOne(id);

    try {
      return await this.prisma.game.delete({
        where: { id },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Game tidak ditemukan');
      }

      throw error;
    }
  }
}