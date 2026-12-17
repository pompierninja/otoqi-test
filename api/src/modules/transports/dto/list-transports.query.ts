import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PageQuery } from '../../../common/pagination/dto/page.query.js';
import { Country, TransportStatus } from '../../../generated/prisma/enums.js';
import { DEFAULT_SORT, SEARCH_MAX_LENGTH, SORT_FIELDS } from '../transports.constants.js';
import type { TransportField } from '../types/transport-field.js';

const A_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
const NOTHING_TO_SEARCH = 'q must contain a letter or a digit';

export class ListTransportsQuery extends PageQuery {
  @ApiPropertyOptional({
    maxLength: SEARCH_MAX_LENGTH,
    description:
      'Words that must each appear in the id, the plate, a place or the driver, ' +
      'accents, case and separators aside',
  })
  @IsOptional()
  // Strings only: a repeated q arrives as an array and gets its 400 from IsString.
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(SEARCH_MAX_LENGTH)
  @Matches(A_LETTER_OR_DIGIT, { message: NOTHING_TO_SEARCH })
  q?: string;

  @ApiPropertyOptional({ enum: TransportStatus })
  @IsOptional()
  @IsEnum(TransportStatus)
  status?: TransportStatus;

  @ApiPropertyOptional({ enum: Country })
  @IsOptional()
  @IsEnum(Country)
  country?: Country;

  @ApiPropertyOptional({ enum: SORT_FIELDS, default: DEFAULT_SORT })
  @IsIn(SORT_FIELDS)
  sort: TransportField = DEFAULT_SORT;
}
