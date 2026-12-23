import { describe, expect, it } from 'vitest';

import {
    columnLetter,
    deletedRowCount,
    describeSummary,
    insertedDayCount,
    intervalFormula,
    planInsertedDates,
    planSummary,
    RecordError,
    roundTo,
    samePlan,
    type CellValue,
} from '../src/record';

/** Made-up numbers in the layout of 記錄: A to U, tools in R to U of rows 1 to 3. */
const header = ['', '日期', '零食熱量', '入睡', '', '間隔天數', '平均零食', 'Weight', 'Fat', '腰圍', '臀圍', '腰臀比', '平均入睡', '備註', '臂圍', '大腿圍', '', 'Tools', '', '入睡換算', ''];
const width = header.length;
const column = (title: string) => header.indexOf(title);

interface Day {
    date: string;
    snack?: number | string;
    sleep?: number;
    interval?: number;
    averageSnack?: number;
    averageSleep?: number;
    weight?: number;
    note?: string;
}

function date(text: string): Date {
    const [year, month, day] = text.split('-').map(Number) as [number, number, number];
    return new Date(year, month - 1, day);
}

/** Days newest first from row 4, with R2 and S2 as the sheet would work them out. */
function snapshot(days: Day[], check?: { snack: CellValue; sleep: CellValue }): CellValue[][] {
    const blank = () => Array<CellValue>(width).fill('');
    const toolValues = blank();
    const toolLabels = blank();
    toolLabels[column('Tools')] = '平均零食';
    toolLabels[column('Tools') + 1] = '平均入睡';
    const numbers = (key: 'snack' | 'sleep') => days.map(day => day[key]).filter(value => typeof value === 'number');
    const average = (values: number[]) => roundTo(values.reduce((sum, value) => sum + value, 0) / values.length, 2);
    toolValues[column('Tools')] = check?.snack ?? average(numbers('snack'));
    toolValues[column('Tools') + 1] = check?.sleep ?? average(numbers('sleep'));

    const rows = days.map(day => {
        const row = blank();
        row[column('日期')] = date(day.date);
        row[column('零食熱量')] = day.snack ?? '';
        row[column('入睡')] = day.sleep ?? '';
        row[column('間隔天數')] = day.interval ?? '';
        row[column('平均零食')] = day.averageSnack ?? '';
        row[column('平均入睡')] = day.averageSleep ?? '';
        row[column('Weight')] = day.weight ?? '';
        row[column('備註')] = day.note ?? '';
        return row;
    });
    return [header, toolValues, toolLabels, ...rows];
}

/** 12/24 to 12/26 to come, the period 12/20 to 12/22, the previous summary on 12/20. */
function typicalDays(): Day[] {
    return [
        { date: '2026-12-26' },
        { date: '2026-12-25' },
        { date: '2026-12-24' },
        { date: '2026-12-23' },
        { date: '2026-12-22', snack: 400, sleep: 1.5 },
        { date: '2026-12-21', snack: 301, sleep: 2.25, note: '晚睡' },
        { date: '2026-12-20', snack: 200, sleep: 2, interval: 14, averageSnack: 380, averageSleep: 1.9, weight: 64, note: '上一期' },
        { date: '2026-12-06', interval: 14, averageSnack: 400, averageSleep: 2, weight: 65 },
    ];
}

describe('planInsertedDates', () => {
    it('dates row 4 and the ten new rows a day apart, up from the date that was in row 5', () => {
        const dates = planInsertedDates(date('2026-12-30'));

        expect(dates).toHaveLength(insertedDayCount + 1);
        expect(dates[0]).toEqual(date('2027-01-10'));
        expect(dates[insertedDayCount]).toEqual(date('2026-12-31'));
    });

    it('refuses when row 5 holds no date', () => {
        expect(() => planInsertedDates('')).toThrow(RecordError);
    });
});

describe('planSummary', () => {
    it('summarizes into the day after the newest 入睡, from the previous summary row on', () => {
        const plan = planSummary(snapshot(typicalDays()));

        expect(plan).toMatchObject({
            summaryRow: 7,
            newestDayRow: 8,
            previousSummaryRow: 10,
            dayCount: 3,
            averageSnack: 300,
            averageSleep: 1.92,
            checkSnack: 300.33,
            checkSleep: 1.92,
            snackMatchesCheck: true,
            sleepMatchesCheck: true,
        });
        expect(plan.summaryDate).toEqual(date('2026-12-23'));
        expect(plan.previousSummaryDate).toEqual(date('2026-12-20'));
        expect(deletedRowCount(plan)).toBe(2);
        expect(intervalFormula(plan)).toBe('=B7-B8');
    });

    it('moves the notes of the deleted rows, oldest first, before the summary row\'s own', () => {
        const days = typicalDays();
        days[3]!.note = '量測日';
        days[4]!.note = '大餐';

        expect(planSummary(snapshot(days)).note).toBe('晚睡；大餐；量測日');
    });

    it('leaves the previous summary row\'s note where it is', () => {
        expect(planSummary(snapshot(typicalDays())).note).toBe('晚睡');
    });

    it('skips blank cells in the averages', () => {
        const days = typicalDays();
        delete days[4]!.snack;

        expect(planSummary(snapshot(days)).averageSnack).toBe(251);
    });

    it('flags R2 or S2 not matching', () => {
        const plan = planSummary(snapshot(typicalDays(), { snack: 999, sleep: '' }));

        expect(plan.snackMatchesCheck).toBe(false);
        expect(plan.sleepMatchesCheck).toBe(false);
        expect(plan.checkSleep).toBeNull();
        expect(describeSummary(plan)).toContain('平均零食：300（⚠ R2：999）\n平均入睡：1.92（⚠ S2：找不到）');
    });

    it('counts R2 and S2 as matching once rounded like G and M', () => {
        const plan = planSummary(snapshot(typicalDays(), { snack: 299.5, sleep: 1.9167 }));

        expect(plan.snackMatchesCheck).toBe(true);
        expect(plan.sleepMatchesCheck).toBe(true);
    });

    it('needs no rows to delete when only the previous summary day has data', () => {
        const days: Day[] = [
            { date: '2026-12-21' },
            { date: '2026-12-20', snack: 200, sleep: 2, interval: 14 },
            { date: '2026-12-06', interval: 14 },
        ];

        const plan = planSummary(snapshot(days));

        expect(plan).toMatchObject({ summaryRow: 4, previousSummaryRow: 5, dayCount: 1 });
        expect(deletedRowCount(plan)).toBe(0);
        expect(describeSummary(plan)).not.toContain('刪除');
    });

    it('refuses when no day has 入睡', () => {
        const days = typicalDays().map(({ sleep: _sleep, ...day }) => day);
        expect(() => planSummary(snapshot(days))).toThrow('沒有任何一列有入睡');
    });

    it('refuses when row 4 already has 入睡', () => {
        expect(() => planSummary(snapshot(typicalDays().slice(4)))).toThrow('先插入 10 天');
    });

    it('refuses without a previous summary row', () => {
        const days = typicalDays().slice(0, 6);
        expect(() => planSummary(snapshot(days))).toThrow('找不到有間隔天數的上一筆總結');
    });

    it('refuses a gap in the dates', () => {
        const days = typicalDays();
        days[4]!.date = '2026-12-21';
        expect(() => planSummary(snapshot(days))).toThrow('第 7 列的日期不是第 8 列的隔天');
    });

    it('refuses to delete a row holding more than the daily cells', () => {
        const days = typicalDays();
        days[5]!.weight = 63;
        expect(() => planSummary(snapshot(days))).toThrow('要刪掉的第 9 列在 H 欄有資料（63）');
    });

    it('refuses a 零食熱量 that is not a number', () => {
        const days = typicalDays();
        days[4]!.snack = '很多';
        expect(() => planSummary(snapshot(days))).toThrow('第 8 列的零食熱量不是數字');
    });

    it('describes what it will write and delete, leaving out matching checks', () => {
        expect(describeSummary(planSummary(snapshot(typicalDays())))).toBe([
            '總結到12/23，共3天',
            '平均零食：300',
            '平均入睡：1.92',
            '備註：晚睡',
            '會刪除8-9列（共2）',
        ].join('\n'));
    });

    it('shows what G or M held before when it differs', () => {
        const days = typicalDays();
        days[3]!.averageSnack = 280;

        expect(describeSummary(planSummary(snapshot(days)))).toContain('平均零食：300（原本 280）\n');
    });

    it('leaves out a blank note', () => {
        const days = typicalDays();
        delete days[5]!.note;

        expect(describeSummary(planSummary(snapshot(days)))).not.toContain('備註');
    });

    it('tells plans apart by what they would write', () => {
        const first = planSummary(snapshot(typicalDays()));
        const days = typicalDays();
        days[4]!.snack = 401;

        expect(samePlan(first, planSummary(snapshot(typicalDays())))).toBe(true);
        expect(samePlan(first, planSummary(snapshot(days)))).toBe(false);
    });
});

describe('helpers', () => {
    it('rounds like the spreadsheet', () => {
        expect(roundTo(354.8643, 0)).toBe(355);
        expect(roundTo(2.0026, 2)).toBe(2);
        expect(roundTo(1.005, 2)).toBe(1.01);
    });

    it('names columns by letter', () => {
        expect([1, 2, 26, 27].map(columnLetter)).toEqual(['A', 'B', 'Z', 'AA']);
    });
});
