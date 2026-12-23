/**
 * Rules of the 記錄 worksheet, free of Apps Script so they can be tested.
 *
 * Day rows run newest first from row 4: B is the date, C 零食熱量 and D 入睡 are filled daily.
 * A summary row is a day row whose F 間隔天數 is set; it averages the day rows since the
 * previous summary row.
 */

/** Cell values as `Range.getValues()` gives them. */
export type CellValue = string | number | boolean | Date;

/** The 記錄 worksheet's gid. The script works on it alone, whatever its name. */
export const recordWorksheetId = 1108333777;

/** The topmost day row: inserted days go right below it. */
export const topDayRow = 4;

export const insertedDayCount = 10;

/** Joins the notes moved to a summary row. */
export const noteSeparator = '；';

/** Titles in row 1. */
export const ColumnTitle = {
    date: '日期',
    snack: '零食熱量',
    sleep: '入睡',
    interval: '間隔天數',
    averageSnack: '平均零食',
    averageSleep: '平均入睡',
    note: '備註',
    waistHipRatio: '腰臀比',
} as const;

export type ColumnKey = keyof typeof ColumnTitle;

/** 1-based column numbers. */
export type Columns = Record<ColumnKey, number>;

/**
 * Labels in row 3 of the averages the sheet works out itself (R2, S2), checked against the
 * script's: the value sits right above its label.
 */
export const CheckLabel = {
    snack: '平均零食',
    sleep: '平均入睡',
} as const;

const headerRow = 1;
const checkValueRow = 2;
const checkLabelRow = 3;

/** A refusal shown to the user as is. */
export class RecordError extends Error {
    override name = 'RecordError';
}

const millisecondsPerDay = 24 * 60 * 60 * 1000;

/** Whole days from `later` back to `earlier`, ignoring the clock time. */
export function daysBetween(later: Date, earlier: Date): number {
    const day = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.round((day(later) - day(earlier)) / millisecondsPerDay);
}

export function addDays(date: Date, days: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function formatDate(date: Date): string {
    return `${date.getMonth() + 1}/${date.getDate()}`;
}

/** Spreadsheet ROUND, for the positive values here. */
export function roundTo(value: number, digits: number): number {
    return Number(`${Math.round(Number(`${value}e${digits}`))}e-${digits}`);
}

export function columnLetter(column: number): string {
    let letters = '';
    for (let rest = column; rest > 0; rest = Math.floor((rest - 1) / 26)) {
        letters = String.fromCharCode(65 + ((rest - 1) % 26)) + letters;
    }
    return letters;
}

const isBlank = (value: CellValue | undefined) => value === undefined || value === '';

/** Every column of `ColumnTitle` by its title in row 1. */
export function findColumns(header: readonly CellValue[]): Columns {
    const missing: string[] = [];
    const columns = {} as Columns;
    for (const [key, title] of Object.entries(ColumnTitle) as [ColumnKey, string][]) {
        const index = header.findIndex(cell => String(cell).trim() === title);
        if (index < 0) {
            missing.push(title);
        }
        columns[key] = index + 1;
    }
    if (missing.length) {
        throw new RecordError(`記錄第 ${headerRow} 列找不到這些欄：${missing.join('、')}`);
    }
    return columns;
}

/** The whole worksheet as `getValues()` of A1 to its last row and column. */
export type Snapshot = readonly (readonly CellValue[])[];

function cell(snapshot: Snapshot, row: number, column: number): CellValue | undefined {
    return snapshot[row - 1]?.[column - 1];
}

function dateAt(snapshot: Snapshot, row: number, columns: Columns): Date {
    const value = cell(snapshot, row, columns.date);
    if (!(value instanceof Date)) {
        throw new RecordError(`第 ${row} 列的${ColumnTitle.date}不是日期。`);
    }
    return value;
}

/** A check value from row 2, found by its label in row 3; null without the label or a number. */
function checkValue(snapshot: Snapshot, label: string): number | null {
    const labels = snapshot[checkLabelRow - 1] ?? [];
    const index = labels.findIndex(value => String(value).trim() === label);
    const value = index < 0 ? undefined : cell(snapshot, checkValueRow, index + 1);
    return typeof value === 'number' ? value : null;
}

/**
 * Dates for rows 4 to 4 + `insertedDayCount` once that many rows are inserted below row 4: each
 * a day after the row below it, counting up from `dateBelow`, the date of row 5 before inserting
 * (which moves down to the row right after them).
 */
export function planInsertedDates(dateBelow: CellValue | undefined): Date[] {
    if (!(dateBelow instanceof Date)) {
        throw new RecordError(`第 ${topDayRow + 1} 列的${ColumnTitle.date}不是日期，不知道從哪天往上接。`);
    }
    return Array.from({ length: insertedDayCount + 1 }, (_, index) =>
        addDays(dateBelow, insertedDayCount + 1 - index));
}

export interface SummaryPlan {
    columns: Columns;
    /** S: the day after the newest day with 入睡, which gets the averages. */
    summaryRow: number;
    summaryDate: Date;
    /** The newest row with 入睡: S + 1. */
    newestDayRow: number;
    /** P: the previous summary row; its own day counts in this period. */
    previousSummaryRow: number;
    previousSummaryDate: Date;
    /** Days from P to S: the rows S + 1 to P, and F of S. */
    dayCount: number;
    averageSnack: number;
    averageSleep: number;
    /** R2 and S2, or null when missing. */
    checkSnack: number | null;
    checkSleep: number | null;
    snackMatchesCheck: boolean;
    sleepMatchesCheck: boolean;
    /** What G and M of S held before, blank as ''. */
    previousAverageSnack: CellValue;
    previousAverageSleep: CellValue;
    /** N of S afterwards: the notes of the deleted rows, oldest first, then S's own. */
    note: string;
}

function numbersIn(snapshot: Snapshot, rows: readonly number[], column: number, title: string): number[] {
    const numbers: number[] = [];
    for (const row of rows) {
        const value = cell(snapshot, row, column);
        if (isBlank(value)) {
            continue;
        }
        if (typeof value !== 'number') {
            throw new RecordError(`第 ${row} 列的${title}不是數字：${String(value)}`);
        }
        numbers.push(value);
    }
    if (!numbers.length) {
        throw new RecordError(`這段期間沒有${title}的資料。`);
    }
    return numbers;
}

const average = (numbers: readonly number[]) => numbers.reduce((sum, value) => sum + value, 0) / numbers.length;

/** Works out a summary from a snapshot; nothing is written. */
export function planSummary(snapshot: Snapshot): SummaryPlan {
    const columns = findColumns(snapshot[headerRow - 1] ?? []);
    const lastRow = snapshot.length;

    let newestDayRow = topDayRow;
    while (newestDayRow <= lastRow && isBlank(cell(snapshot, newestDayRow, columns.sleep))) {
        newestDayRow++;
    }
    if (newestDayRow > lastRow) {
        throw new RecordError(`沒有任何一列有${ColumnTitle.sleep}。`);
    }
    const summaryRow = newestDayRow - 1;
    if (summaryRow < topDayRow) {
        throw new RecordError(`第 ${topDayRow} 列就有${ColumnTitle.sleep}，上面沒有隔天那一列可以放總結。先插入 10 天。`);
    }
    if (!isBlank(cell(snapshot, summaryRow, columns.interval))) {
        throw new RecordError(`第 ${summaryRow} 列已經有${ColumnTitle.interval}，看起來已經總結過了。`);
    }

    let previousSummaryRow = newestDayRow;
    while (previousSummaryRow <= lastRow && isBlank(cell(snapshot, previousSummaryRow, columns.interval))) {
        previousSummaryRow++;
    }
    if (previousSummaryRow > lastRow) {
        throw new RecordError(`第 ${newestDayRow} 列以下找不到有${ColumnTitle.interval}的上一筆總結。`);
    }

    // Every row from S to P is the day after the row below it: no gap, no repeat.
    for (let row = summaryRow; row < previousSummaryRow; row++) {
        if (daysBetween(dateAt(snapshot, row, columns), dateAt(snapshot, row + 1, columns)) !== 1) {
            throw new RecordError(`第 ${row} 列的${ColumnTitle.date}不是第 ${row + 1} 列的隔天，日期要逐日連續才能總結。`);
        }
    }

    // Rows to delete may hold only the daily cells; anything else would be lost.
    const keptByDeletion = new Set([columns.date, columns.snack, columns.sleep, columns.note, columns.waistHipRatio]);
    for (let row = newestDayRow; row < previousSummaryRow; row++) {
        const values = snapshot[row - 1] ?? [];
        values.forEach((value, index) => {
            if (!keptByDeletion.has(index + 1) && !isBlank(value)) {
                throw new RecordError(`要刪掉的第 ${row} 列在 ${columnLetter(index + 1)} 欄有資料（${String(value)}），沒有總結。`);
            }
        });
    }

    const periodRows = Array.from(
        { length: previousSummaryRow - summaryRow },
        (_, index) => newestDayRow + index,
    );
    const averageSnack = average(numbersIn(snapshot, periodRows, columns.snack, ColumnTitle.snack));
    const averageSleep = average(numbersIn(snapshot, periodRows, columns.sleep, ColumnTitle.sleep));
    const checkSnack = checkValue(snapshot, CheckLabel.snack);
    const checkSleep = checkValue(snapshot, CheckLabel.sleep);
    const roundedSleep = roundTo(averageSleep, 2);

    const notes: string[] = [];
    for (let row = previousSummaryRow - 1; row >= newestDayRow; row--) {
        notes.push(String(cell(snapshot, row, columns.note) ?? '').trim());
    }
    notes.push(String(cell(snapshot, summaryRow, columns.note) ?? '').trim());

    const summaryDate = dateAt(snapshot, summaryRow, columns);
    const previousSummaryDate = dateAt(snapshot, previousSummaryRow, columns);
    return {
        columns,
        summaryRow,
        summaryDate,
        newestDayRow,
        previousSummaryRow,
        previousSummaryDate,
        dayCount: daysBetween(summaryDate, previousSummaryDate),
        averageSnack: roundTo(averageSnack, 0),
        averageSleep: roundedSleep,
        checkSnack,
        checkSleep,
        snackMatchesCheck: checkSnack === roundTo(averageSnack, 2),
        sleepMatchesCheck: checkSleep === roundedSleep,
        previousAverageSnack: cell(snapshot, summaryRow, columns.averageSnack) ?? '',
        previousAverageSleep: cell(snapshot, summaryRow, columns.averageSleep) ?? '',
        note: notes.filter(Boolean).join(noteSeparator),
    };
}

/** Rows the summary deletes: from S + 1 up to, not including, P. */
export function deletedRowCount(plan: SummaryPlan): number {
    return plan.previousSummaryRow - plan.newestDayRow;
}

/** F of S once the day rows are gone: S's date minus P's, which then sits right below. */
export function intervalFormula(plan: SummaryPlan): string {
    const date = columnLetter(plan.columns.date);
    return `=${date}${plan.summaryRow}-${date}${plan.summaryRow + 1}`;
}

/** Whether two plans would write the same, so a confirmed plan still holds. */
export function samePlan(first: SummaryPlan, second: SummaryPlan): boolean {
    const key = (plan: SummaryPlan) => JSON.stringify(plan, (_, value: unknown) =>
        value instanceof Date ? value.getTime() : value);
    return key(first) === key(second);
}

function withPrevious(value: number, previous: CellValue): string {
    return isBlank(previous) || previous === value ? String(value) : `${value}（原本 ${String(previous)}）`;
}

const shown = (value: number | null) => (value === null ? '找不到' : String(value));

/** The confirmation shown before summarizing. */
export function describeSummary(plan: SummaryPlan): string {
    const lastDay = addDays(plan.summaryDate, -1);
    const lines: string[] = [];
    if (!plan.snackMatchesCheck) {
        lines.push(`⚠ ${ColumnTitle.averageSnack}跟 R2（${shown(plan.checkSnack)}）不符。`);
    }
    if (!plan.sleepMatchesCheck) {
        lines.push(`⚠ ${ColumnTitle.averageSleep}跟 S2（${shown(plan.checkSleep)}）不符。`);
    }
    if (lines.length) {
        lines.push('');
    }
    lines.push(
        `總結到第 ${plan.summaryRow} 列（${formatDate(plan.summaryDate)}）`,
        `期間：${formatDate(plan.previousSummaryDate)}–${formatDate(lastDay)}，共 ${plan.dayCount} 天`,
        `${ColumnTitle.averageSnack}：${withPrevious(plan.averageSnack, plan.previousAverageSnack)}（R2：${shown(plan.checkSnack)}）`,
        `${ColumnTitle.averageSleep}：${withPrevious(plan.averageSleep, plan.previousAverageSleep)}（S2：${shown(plan.checkSleep)}）`,
        `${ColumnTitle.note}：${plan.note || '（無）'}`,
        '',
    );
    const deleted = deletedRowCount(plan);
    if (deleted) {
        const lastDeleted = plan.previousSummaryRow - 1;
        lines.push(`刪掉第 ${plan.newestDayRow}–${lastDeleted} 列（${formatDate(lastDay)}–${formatDate(addDays(plan.previousSummaryDate, 1))}，${deleted} 天的每日資料），`);
    }
    lines.push(`清空第 ${plan.previousSummaryRow} 列（${formatDate(plan.previousSummaryDate)}）的${ColumnTitle.snack}、${ColumnTitle.sleep}。`);
    return lines.join('\n');
}
