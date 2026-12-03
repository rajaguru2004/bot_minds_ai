/**
 * Applications (Modules 1, 2, 9 and the audit trail of Module 10).
 *
 * preview(): live calculation while someone types; nothing is saved.
 * create():  the applicant submits a case (status SUBMITTED).
 * update():  the underwriter saves a review (status REVIEWED).
 * list():    the underwriter queue.
 * get():     one case with its latest numbers and full history.
 *
 * Every save stores the inputs in their own tables AND a Report snapshot
 * (exact input + full result). Snapshots are never edited, so the history
 * shows who changed what and what the numbers were at each point.
 */
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type Author } from '@prisma/client';
import { BenchmarksService } from '../benchmarks/benchmarks.service';
import { qualify, type QualificationResult } from '../calc/qualify';
import { PrismaService } from '../prisma.service';
import { validateCase, type CaseInput } from '../schemas';

@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly benchmarks: BenchmarksService,
  ) {}

  async preview(raw: unknown) {
    const { value, errors } = validateCase(raw);
    const result = qualify(value, await this.benchmarks.rowsFor(value.applicant.occupation));
    return { result, errors };
  }

  async create(raw: unknown) {
    const { value, result } = await this.validateOrThrow(raw);
    const applicant = await this.prisma.applicant.create({
      data: { ...this.applicantFields(value), ...this.children(value, result, 'APPLICANT') },
    });
    return { id: applicant.id, appNumber: applicant.appNumber, result };
  }

  async update(id: string, raw: unknown) {
    await this.findOrThrow(id);
    const { value, result } = await this.validateOrThrow(raw);
    // Replace the input rows in one transaction; the Report history is only ever appended.
    const where = { applicantId: id };
    await this.prisma.$transaction([
      this.prisma.incomeItem.deleteMany({ where }),
      this.prisma.variableIncome.deleteMany({ where }),
      this.prisma.debt.deleteMany({ where }),
      this.prisma.document.deleteMany({ where }),
      this.prisma.applicant.update({
        where: { id },
        data: { ...this.applicantFields(value), status: 'REVIEWED', ...this.children(value, result, 'UNDERWRITER') },
      }),
    ]);
    return this.get(id);
  }

  async list() {
    const applicants = await this.prisma.applicant.findMany({
      orderBy: { createdAt: 'desc' },
      include: { reports: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    return applicants.map(({ reports, ...a }) => {
      const result = reports[0]?.result as unknown as QualificationResult | undefined;
      return {
        ...a,
        qualifyingMonthlyIncome: result?.qualifyingMonthlyIncome ?? null,
        dti: result?.dti.dti ?? null,
        warnings: result?.flags.filter((f) => f.severity === 'warning').length ?? 0,
        status: a.status,
      };
    });
  }

  async get(id: string) {
    const applicant = await this.findOrThrow(id);
    const reports = await this.prisma.report.findMany({ where: { applicantId: id }, orderBy: { createdAt: 'desc' } });
    const latest = reports[0];
    return {
      applicant,
      input: latest.input as unknown as CaseInput,
      result: latest.result as unknown as QualificationResult,
      history: reports.map((r) => {
        const result = r.result as unknown as QualificationResult;
        return {
          id: r.id,
          author: r.author,
          createdAt: r.createdAt,
          qualifyingMonthlyIncome: result.qualifyingMonthlyIncome,
          dti: result.dti.dti,
          warnings: result.flags.filter((f) => f.severity === 'warning').length,
        };
      }),
    };
  }

  private async validateOrThrow(raw: unknown) {
    const { value, errors } = validateCase(raw);
    if (errors.length > 0) {
      throw new BadRequestException({ message: 'Please fix the highlighted fields', errors });
    }
    const result = qualify(value, await this.benchmarks.rowsFor(value.applicant.occupation));
    return { value, result };
  }

  private async findOrThrow(id: string) {
    const applicant = await this.prisma.applicant.findUnique({ where: { id } });
    if (!applicant) throw new NotFoundException('Application not found');
    return applicant;
  }

  private applicantFields(value: CaseInput) {
    const { name, occupation, location, employmentType } = value.applicant;
    return { name, occupation, location, employmentType };
  }

  // Nested rows for one save: inputs, calculated monthly amounts and the audit snapshot.
  private children(value: CaseInput, result: QualificationResult, author: Author) {
    const json = (x: unknown) => x as Prisma.InputJsonValue;
    return {
      incomeItems: {
        create: result.incomeLines.map((l) => ({
          type: l.type,
          amount: l.amount,
          frequency: l.frequency,
          hoursPerWeek: l.hoursPerWeek,
          monthlyAmount: l.monthly,
          formula: l.formula,
        })),
      },
      variableIncome: { create: value.variableIncome },
      debts: { create: value.debts },
      documents:
        value.document && result.document
          ? {
              create: {
                fileName: value.document.fileName,
                extracted: json(value.document),
                verification: json(result.document.verification),
              },
            }
          : undefined,
      reports: { create: { author, input: json(value), result: json(result) } },
    };
  }
}
