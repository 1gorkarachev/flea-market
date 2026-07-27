import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { ProductGender } from '../../common/enums/product-gender.enum';
import { ProductSort } from '../../common/enums/product-sort.enum';

export class QueryProductDto {
  @IsOptional()
  @IsMongoId()
  category?: string;

  @IsOptional()
  @IsEnum(ProductSort)
  sort?: ProductSort = ProductSort.Newest;

  @IsOptional()
  @IsMongoId()
  brand?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',') : value))
  @IsArray()
  @IsEnum(ProductGender, { each: true })
  gender?: ProductGender[];

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}
