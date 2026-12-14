import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Prisma } from '../../../generated/prisma/client.js';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, MIN_PAGE_SIZE } from '../pagination.constants.js';

// The sort fields are each list's own, so a list extends this with them and its filters.
export class PageQuery {
  @ApiPropertyOptional({ enum: Prisma.SortOrder, default: Prisma.SortOrder.asc })
  @IsEnum(Prisma.SortOrder)
  order: Prisma.SortOrder = Prisma.SortOrder.asc;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: MIN_PAGE_SIZE,
    maximum: MAX_PAGE_SIZE,
    default: DEFAULT_PAGE_SIZE,
  })
  @Type(() => Number)
  @IsInt()
  @Min(MIN_PAGE_SIZE)
  @Max(MAX_PAGE_SIZE)
  limit: number = DEFAULT_PAGE_SIZE;

  @ApiPropertyOptional({ description: "The next page's position, from the Link header; opaque" })
  @IsOptional()
  @IsString()
  cursor?: string;
}
