/**
 * HTTP routes for cases (all under /api):
 *   POST /calculate          live preview while typing (always 200: result + field errors)
 *   POST /applications       applicant submits (400 with field errors if anything is invalid)
 *   GET  /applications       underwriter queue
 *   GET  /applications/:id   one case: latest numbers + history
 *   PUT  /applications/:id   underwriter saves a review
 */
import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { ApplicationsService } from './applications.service';

@Controller()
export class ApplicationsController {
  constructor(private readonly applications: ApplicationsService) {}

  @Post('calculate')
  @HttpCode(200)
  calculate(@Body() body: unknown) {
    return this.applications.preview(body);
  }

  @Post('applications')
  create(@Body() body: unknown) {
    return this.applications.create(body);
  }

  @Get('applications')
  list() {
    return this.applications.list();
  }

  @Get('applications/:id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.applications.get(id);
  }

  @Put('applications/:id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    return this.applications.update(id, body);
  }
}
