import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model, Types } from 'mongoose';
import { Permission } from '../common/enums/permission.enum';
import { Role, RoleDocument } from '../roles/schemas/role.schema';
import { User, UserDocument } from './schemas/user.schema';
import { UsersService } from './users.service';

const SYSTEM_ADMIN_ROLE_NAME = 'Администратор';

@Injectable()
export class AdminSeedService implements OnModuleInit {
  private readonly logger = new Logger(AdminSeedService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
    @InjectModel(Role.name) private readonly roleModel: Model<RoleDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async onModuleInit() {
    const adminRole = await this.ensureSystemAdminRole();
    await this.repairLegacyUserRoles(adminRole._id.toString());

    const email = this.configService.get<string>('ADMIN_EMAIL');
    const password = this.configService.get<string>('ADMIN_PASSWORD');

    if (!email || !password) {
      this.logger.warn(
        'ADMIN_EMAIL / ADMIN_PASSWORD не заданы — сидирование администратора пропущено',
      );
      return;
    }

    const existing = await this.usersService.findByEmail(email);
    if (existing) {
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await this.usersService.createWithHash(email, passwordHash, adminRole._id.toString());
    this.logger.log(`Создан администратор по умолчанию: ${email}`);
  }

  private async ensureSystemAdminRole(): Promise<RoleDocument> {
    const allPermissions = Object.values(Permission);
    let role = await this.roleModel.findOne({ isSystem: true }).exec();
    if (!role) {
      role = await this.roleModel.create({
        name: SYSTEM_ADMIN_ROLE_NAME,
        permissions: allPermissions,
        isSystem: true,
      });
      this.logger.log(`Создана системная роль: ${SYSTEM_ADMIN_ROLE_NAME}`);
    } else {
      // При добавлении новых разделов админки системная роль должна получать
      // на них права автоматически, иначе после деплоя админ теряет к ним доступ
      const missing = allPermissions.filter((p) => !role!.permissions.includes(p));
      if (missing.length > 0) {
        role.permissions = allPermissions;
        await role.save();
        this.logger.log(`Обновлены права системной роли: добавлено ${missing.join(', ')}`);
      }
    }
    return role;
  }

  // Раньше role было строковым enum-полем ('admin' | 'customer') прямо на
  // пользователе. Переводим такие значения на ссылку на Role-документ.
  private async repairLegacyUserRoles(adminRoleId: string): Promise<void> {
    const collection = this.userModel.collection;

    const legacyAdminsCount = await collection.countDocuments({ role: 'admin' });
    if (legacyAdminsCount > 0) {
      await collection.updateMany(
        { role: 'admin' },
        { $set: { role: new Types.ObjectId(adminRoleId) } },
      );
      this.logger.log(`Мигрировано пользователей с ролью admin: ${legacyAdminsCount}`);
    }

    const legacyCustomersCount = await collection.countDocuments({ role: 'customer' });
    if (legacyCustomersCount > 0) {
      let customerRole = await this.roleModel.findOne({ name: 'Клиент' }).exec();
      if (!customerRole) {
        customerRole = await this.roleModel.create({ name: 'Клиент', permissions: [] });
      }
      await collection.updateMany(
        { role: 'customer' },
        { $set: { role: new Types.ObjectId(customerRole._id.toString()) } },
      );
      this.logger.log(`Мигрировано пользователей с ролью customer: ${legacyCustomersCount}`);
    }
  }
}
