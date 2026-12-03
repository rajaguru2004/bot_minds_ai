# Salary benchmark data: source and limits

`Salary_Dataset_with_Extra_Features.csv` is the only input to `prisma/seed.ts`, which turns it into the
`SalaryBenchmark` table. No benchmark number is typed by hand.

## Source

| | |
|---|---|
| Dataset | "Software Industry Salary Dataset - 2022" by Sourav Banerjee, Kaggle, version 14 (updated 2022-07-17): <https://www.kaggle.com/datasets/iamsouravbanerjee/software-professional-salaries-2022> |
| Origin | The Kaggle description says: "This Dataset is created from https://www.glassdoor.co.in/". The figures are salaries that Glassdoor users reported. |
| File | `Salary_Dataset_with_Extra_Features.csv`, 22,770 rows, 1,810,311 bytes, SHA-256 `ee1883900b9d9a6061c7f7e455d038640a5b125fe335705159a9764c2c455086`. Committed unchanged. |
| Downloaded | 2026-12-03 from the GitHub mirror <https://raw.githubusercontent.com/Sudipto892/Software-Professional-Salaries-Dashboard-2022/main/Salary_Dataset_with_Extra_Features.csv>. A second mirror (`imran5012/Software-Salary-Predictor-Machine-Learning-based-Salary-Estimation`) has a byte-identical copy. Kaggle itself needs a login to download. |
| Licence | **Not an open licence.** Kaggle's licence field reads "Other (specified in description)", and the description names no licence. The data is public and cited here, which suits a non-commercial demo. Replace it before any real use, for example with PLFS unit-level data from MoSPI (Government Open Data License - India; it needs a free login at microdata.gov.in). |
| Year | 2022. Not adjusted for wage growth since then. |

## Columns used

- `Salary`: total annual compensation in ₹ (Glassdoor's average for that company, job title and location)
- `Location`: the company's location, which is a city or, for Madhya Pradesh and Kerala, a state
- `Employment Status`: Full Time, Intern, Contractor or Trainee
- `Job Roles`: the dataset author's grouping of the 1,084 job titles into 11 roles

The seed does not use `Rating`, `Company Name`, `Job Title` or `Salaries Reported`.

## Cleaning steps (all in `prisma/seed.ts`)

1. Keep only `Employment Status = Full Time`. This drops 2,687 of the 22,770 rows (Intern 2,106, Contractor 548, Trainee 33).
2. Keep salaries from ₹1,00,000 to ₹1,00,00,000 a year. This drops 146 rows below the floor, most of which look like monthly figures or stipends (e.g. "Android Developer, 72,000"), and 1 row above the cap (₹9,00,00,000 for an SDE in New Delhi). 19,936 rows remain.
3. Rename role codes to job names: SDE → Software Development Engineer, Android → Android Developer, Frontend → Front End Developer, Java → Java Developer, Testing → Test Engineer, IOS → iOS Developer, Backend → Backend Developer, Web → Web Developer, Python → Python Developer, Database → Database Administrator, Mobile → Mobile App Developer.
4. Group the rows by (occupation, location) and keep each group with at least 10 rows. Three single-row groups are dropped (Backend in Mumbai, Database in Chennai, iOS in Mumbai). Every row also counts toward its occupation's "All India" group.
5. Compute p10, median and p90 with linear interpolation (`percentile()` in `src/calc/benchmark.ts`), rounded to whole rupees.

**Result:** 50 rows covering 11 occupations: 39 city or state rows plus 11 All India rows. Sample sizes run from 68 (Software Development Engineer, Jaipur) to 6,850 (Software Development Engineer, All India).

## Limitations

- **Unit of a row.** Each CSV row is one company's average for one job title in one location. The seed counts each row once and does not weight by `Salaries Reported`, which is 1 for 80% of rows. So `sampleSize` is a count of company averages, and the percentiles describe the spread across employers more than across individuals.
- **Coverage.** Only software and IT jobs are covered. An applicant in any other occupation gets no benchmark. There are 10 locations: 8 cities plus 2 states. Coverage is uneven: Java Developer appears only in Chennai and Hyderabad, and Web Developer, Database Administrator and Mobile App Developer appear only in Bangalore. Other cities fall back to the All India row.
- **Self-reported and not representative.** Glassdoor users lean towards larger, private-sector, urban employers. Unlike PLFS, this is not a sample survey.
- **Total compensation, not base pay.** The figures can include bonuses, while the app compares them with base pay. This makes the "below p10" check slightly more likely to fire.
- **Age.** The figures date from 2022 and are about four years old.
- **Judgement calls.** The full-time filter, the ₹1 lakh and ₹1 crore bounds, and the minimum of 10 rows are choices documented above, not properties of the data.
