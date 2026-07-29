import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { Role, RoleDocument } from './schemas/role.schema';

@Injectable()
export class RolesService {
  constructor(
    @InjectModel(Role.name) private readonly roleModel: Model<RoleDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  findAll(): Promise<RoleDocument[]> {
    return this.roleModel.find().sort({ name: 1 }).exec();
  }

  async findOne(id: string): Promise<RoleDocument> {
    const role = await this.roleModel.findById(id).exec();
    if (!role) {
      throw new NotFoundException('Роль не найдена');
    }
    return role;
  }

  async create(dto: CreateRoleDto): Promise<RoleDocument> {
    try {
      return await this.roleModel.create(dto);
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('Роль с таким названием уже существует');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateRoleDto): Promise<RoleDocument> {
    try {
      const role = await this.roleModel.findByIdAndUpdate(id, dto, { new: true }).exec();
      if (!role) {
        throw new NotFoundException('Роль не найдена');
      }
      return role;
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('Роль с таким названием уже существует');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const role = await this.roleModel.findById(id).exec();
    if (!role) {
      throw new NotFoundException('Роль не найдена');
    }
    if (role.isSystem) {
      throw new BadRequestException('Системную роль администратора нельзя удалить');
    }

    const usedByUsers = await this.userModel.exists({ role: id });
    if (usedByUsers) {
      throw new BadRequestException('Нельзя удалить роль, которая назначена пользователям');
    }

    await this.roleModel.findByIdAndDelete(id).exec();
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return Boolean(error) && typeof error === 'object' && (error as { code?: number }).code === 11000;
  }
}
