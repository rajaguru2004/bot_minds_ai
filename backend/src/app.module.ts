/**
 * Wires the API together: every controller (HTTP routes) and service.
 * Kept as one module on purpose; the folders already show the split:
 *   applications/  cases: preview, submit, review, queue, history
 *   benchmarks/    salary benchmark data for dropdowns and checks
 *   documents/     payslip upload → OCR service → extracted fields + YTD check
 *   calc/          pure business rules (no HTTP, no database)
 */
import { Module } from '@nestjs/common';
import { ApplicationsController } from './applications/applications.controller';
import { ApplicationsService } from './applications/applications.service';
import { BenchmarksController } from './benchmarks/benchmarks.controller';
import { BenchmarksService } from './benchmarks/benchmarks.service';
import { DocumentsController } from './documents/documents.controller';
import { PrismaService } from './prisma.service';

@Module({
  controllers: [ApplicationsController, BenchmarksController, DocumentsController],
  providers: [PrismaService, ApplicationsService, BenchmarksService],
})
export class AppModule {}
