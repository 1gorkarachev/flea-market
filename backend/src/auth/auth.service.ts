import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RoleDocument } from '../roles/schemas/role.schema';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    // findByEmail всегда populate('role') — приводим тип после популяции
    const role = user.role as unknown as RoleDocument;

    const payload = { sub: user._id.toString(), email: user.email, permissions: role.permissions };
    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user._id.toString(),
        email: user.email,
        role: { id: role._id.toString(), name: role.name, permissions: role.permissions },
      },
    };
  }

  async me(userId: string) {
    const user = await this.usersService.findOne(userId);
    const role = user.role as unknown as RoleDocument;
    return {
      id: user._id.toString(),
      email: user.email,
      role: { id: role._id.toString(), name: role.name, permissions: role.permissions },
    };
  }
}
