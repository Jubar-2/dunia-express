import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto/create-user.dto.js';
import { sanitizeUser, type UserResponseDto } from './dto/user-response.dto.js';
import { UsersRepository } from './users.repository.js';
import { PasswordService } from '../common/security/password/password.service.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordService: PasswordService,
  ) {}

  async create(
    data: CreateUserDto,
    actorUserId?: string,
  ): Promise<UserResponseDto> {
    const normalizedEmail = data.email.trim().toLowerCase();
    const existing = await this.usersRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictException('User with this email already exists');
    }

    let validatedRoleId: number | undefined;
    if (data.roll !== undefined && data.roll !== null) {
      const targetRole = await this.usersRepository.findRoleById(data.roll);
      if (!targetRole) {
        throw new BadRequestException('Invalid role ID');
      }

      if (targetRole.name.toLowerCase() === 'owner') {
        const actor = actorUserId
          ? await this.usersRepository.findById(actorUserId)
          : null;
        const actorRole = actor?.roll
          ? await this.usersRepository.findRoleById(actor.roll)
          : null;

        if (!actorRole || actorRole.name.toLowerCase() !== 'owner') {
          throw new ForbiddenException(
            'Only an owner can assign the owner role',
          );
        }
      }

      validatedRoleId = targetRole.id;
    }

    const hashedPassword = await this.passwordService.hashPassword(
      data.password,
    );

    const user = await this.usersRepository.create({
      fullName: data.fullName,
      email: normalizedEmail,
      password: hashedPassword,
      phone: data.phone,
      avatar: data.avatar,
      roll: validatedRoleId,
      status: 'active',
    });

    return sanitizeUser(user);
  }

  async findById(id: string): Promise<UserResponseDto> {
    const user = await this.usersRepository.findById(id);
    if (!user) {
      throw new ConflictException('User not found');
    }
    return sanitizeUser(user);
  }
}
