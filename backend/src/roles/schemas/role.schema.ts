import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { Permission } from '../../common/enums/permission.enum';

export type RoleDocument = Role & Document;

@Schema({ timestamps: true })
export class Role {
  @Prop({ required: true, trim: true, unique: true })
  name: string;

  @Prop({ type: [String], enum: Object.values(Permission), default: [] })
  permissions: Permission[];

  // Системную роль (администратор по умолчанию) нельзя удалить —
  // иначе можно случайно остаться без доступа к разделу пользователей
  @Prop({ default: false })
  isSystem: boolean;
}

export const RoleSchema = SchemaFactory.createForClass(Role);
