import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/auth.decorators.js';
import { CurrentScreeningInstrumentEnvelopeDto } from './screening.dto.js';

@ApiTags('screening')
@Controller('screening')
export class ScreeningController {
  @Public()
  @Get('instruments/current')
  @ApiOkResponse({ type: CurrentScreeningInstrumentEnvelopeDto })
  currentInstrument(): CurrentScreeningInstrumentEnvelopeDto {
    return { data: { mode: 'REFLECTION_ONLY' } };
  }
}
