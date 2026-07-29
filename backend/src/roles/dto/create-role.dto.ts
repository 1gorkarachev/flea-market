import { IsArray, IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { Permission } from '../../common/enums/permission.enum';

export class CreateRoleDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsArray()
  @IsEnum(Permission, { each: true })
  permissions: Permission[];
}
