import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  // passwordHash помечен select: false в схеме — здесь он явно нужен для bcrypt.compare
  findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.toLowerCase() })
      .select('+passwordHash')
      .populate('role')
      .exec();
  }

  findAll(): Promise<UserDocument[]> {
    return this.userModel.find().populate('role').sort({ email: 1 }).exec();
  }

  async findOne(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id).populate('role').exec();
    if (!user) {
      throw new NotFoundException('Пользователь не найден');
    }
    return user;
  }

  // Используется сидированием администратора при старте — пароль уже захеширован
  createWithHash(email: string, passwordHash: string, roleId: string): Promise<UserDocument> {
    return this.userModel.create({ email: email.toLowerCase(), passwordHash, role: roleId });
  }

  async create(dto: CreateUserDto): Promise<UserDocument> {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    try {
      const created = await this.userModel.create({
        email: dto.email.toLowerCase(),
        passwordHash,
        role: dto.roleId,
      });
      // create() возвращает документ в памяти, на который select: false ещё не
      // подействовал — перечитываем через findById, чтобы не отдать хеш пароля
      return (await this.userModel.findById(created._id).populate('role').exec())!;
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('Пользователь с таким email уже существует');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateUserDto): Promise<UserDocument> {
    const update: Record<string, unknown> = {};
    if (dto.email) update.email = dto.email.toLowerCase();
    if (dto.roleId) update.role = dto.roleId;
    if (dto.password) update.passwordHash = await bcrypt.hash(dto.password, 10);

    try {
      const user = await this.userModel
        .findByIdAndUpdate(id, update, { new: true })
        .populate('role')
        .exec();
      if (!user) {
        throw new NotFoundException('Пользователь не найден');
      }
      return user;
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('Пользователь с таким email уже существует');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const result = await this.userModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException('Пользователь не найден');
    }
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return Boolean(error) && typeof error === 'object' && (error as { code?: number }).code === 11000;
  }
}
