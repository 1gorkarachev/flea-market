import { IsMongoId, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateCategoryDto {
  @IsString()
  @MinLength(1)
  name: string;

  // null/отсутствие поля = категория верхнего уровня
  @IsOptional()
  @IsMongoId()
  parent?: string | null;
}
