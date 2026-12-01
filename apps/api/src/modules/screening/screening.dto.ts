import { ApiProperty } from '@nestjs/swagger';

export const screeningModes = ['REFLECTION_ONLY'] as const;
export type ScreeningMode = (typeof screeningModes)[number];

export class CurrentScreeningInstrumentDto {
  @ApiProperty({ enum: [...screeningModes] })
  mode!: ScreeningMode;
}

export class CurrentScreeningInstrumentEnvelopeDto {
  @ApiProperty({ type: CurrentScreeningInstrumentDto })
  data!: CurrentScreeningInstrumentDto;
}
