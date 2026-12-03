/**
 * GET /api/benchmarks/options: occupations and cities that have salary data,
 * used to fill the applicant form's dropdowns.
 */
import { Controller, Get } from '@nestjs/common';
import { BenchmarksService } from './benchmarks.service';

@Controller('benchmarks')
export class BenchmarksController {
  constructor(private readonly benchmarks: BenchmarksService) {}

  @Get('options')
  options() {
    return this.benchmarks.options();
  }
}
