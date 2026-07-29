import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes, Types } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  // select: false — хеш пароля не должен попадать в обычные ответы API (например, список пользователей)
  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Role', required: true })
  role: Types.ObjectId;
}

export const UserSchema = SchemaFactory.createForClass(User);
