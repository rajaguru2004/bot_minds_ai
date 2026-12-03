-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('SUBMITTED', 'REVIEWED');

-- CreateEnum
CREATE TYPE "IncomeType" AS ENUM ('BASE', 'OVERTIME', 'BONUS', 'COMMISSION', 'RENTAL', 'OTHER');

-- CreateEnum
CREATE TYPE "Frequency" AS ENUM ('HOURLY', 'WEEKLY', 'BIWEEKLY', 'SEMIMONTHLY', 'MONTHLY', 'ANNUAL');

-- CreateEnum
CREATE TYPE "VariableIncomeType" AS ENUM ('OVERTIME', 'BONUS', 'COMMISSION');

-- CreateEnum
CREATE TYPE "Author" AS ENUM ('APPLICANT', 'UNDERWRITER');

-- CreateTable
CREATE TABLE "Applicant" (
    "id" TEXT NOT NULL,
    "appNumber" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "occupation" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "employmentType" TEXT NOT NULL,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'SUBMITTED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Applicant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IncomeItem" (
    "id" TEXT NOT NULL,
    "applicantId" TEXT NOT NULL,
    "type" "IncomeType" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "frequency" "Frequency" NOT NULL,
    "hoursPerWeek" DECIMAL(6,2),
    "monthlyAmount" DECIMAL(14,2) NOT NULL,
    "formula" TEXT NOT NULL,

    CONSTRAINT "IncomeItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VariableIncome" (
    "id" TEXT NOT NULL,
    "applicantId" TEXT NOT NULL,
    "type" "VariableIncomeType" NOT NULL,
    "previousYear" DECIMAL(14,2) NOT NULL,
    "recentYear" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "VariableIncome_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Debt" (
    "id" TEXT NOT NULL,
    "applicantId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "monthlyPayment" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "Debt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Document" (
    "id" TEXT NOT NULL,
    "applicantId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "extracted" JSONB NOT NULL,
    "verification" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL,
    "applicantId" TEXT NOT NULL,
    "author" "Author" NOT NULL,
    "input" JSONB NOT NULL,
    "result" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalaryBenchmark" (
    "id" TEXT NOT NULL,
    "occupation" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "p10" INTEGER NOT NULL,
    "median" INTEGER NOT NULL,
    "p90" INTEGER NOT NULL,
    "sampleSize" INTEGER NOT NULL,
    "source" TEXT NOT NULL,
    "year" INTEGER NOT NULL,

    CONSTRAINT "SalaryBenchmark_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Applicant_appNumber_key" ON "Applicant"("appNumber");

-- CreateIndex
CREATE UNIQUE INDEX "SalaryBenchmark_occupation_location_key" ON "SalaryBenchmark"("occupation", "location");

-- AddForeignKey
ALTER TABLE "IncomeItem" ADD CONSTRAINT "IncomeItem_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "Applicant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VariableIncome" ADD CONSTRAINT "VariableIncome_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "Applicant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Debt" ADD CONSTRAINT "Debt_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "Applicant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "Applicant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "Applicant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
