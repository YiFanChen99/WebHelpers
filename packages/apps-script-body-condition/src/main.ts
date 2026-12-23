/**
 * Entry points. scripts/build.mjs declares a global function for each export here,
 * because Apps Script only finds top-level function declarations.
 */
import {
    describeSummary,
    deletedRowCount,
    findColumns,
    formatDate,
    insertedDayCount,
    intervalFormula,
    planInsertedDates,
    planSummary,
    RecordError,
    recordWorksheetId,
    samePlan,
    topDayRow,
    type CellValue,
    type Snapshot,
} from './record';

const menuTitle = 'Ekko';
const lockWaitMilliseconds = 10_000;

export function onOpen(): void {
    SpreadsheetApp.getUi()
        .createMenu(menuTitle)
        .addItem(`插入 ${insertedDayCount} 天`, 'insertDays')
        .addItem('總結記錄', 'summarizeRecords')
        .addToUi();
}

function recordSheet(): GoogleAppsScript.Spreadsheet.Sheet {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()
        .find(candidate => candidate.getSheetId() === recordWorksheetId);
    if (!sheet) {
        throw new RecordError(`找不到 gid ${recordWorksheetId} 的工作表（記錄）。`);
    }
    return sheet;
}

function readSnapshot(sheet: GoogleAppsScript.Spreadsheet.Sheet): Snapshot {
    return sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues() as Snapshot;
}

/** Runs a menu item: a `RecordError` becomes an alert. */
function run(work: () => void): void {
    try {
        work();
    } catch (error) {
        if (error instanceof RecordError) {
            SpreadsheetApp.getUi().alert(error.message);
            return;
        }
        throw error;
    }
}

/** Runs `work` holding the document lock, flushing its writes before releasing it. */
function withLock<T>(work: () => T): T {
    const lock = LockService.getDocumentLock();
    if (!lock.tryLock(lockWaitMilliseconds)) {
        throw new RecordError('另一個操作還在進行，請稍後再試。');
    }
    try {
        const result = work();
        SpreadsheetApp.flush();
        return result;
    } finally {
        lock.releaseLock();
    }
}

/** Inserts ten rows below row 4 and dates them and row 4, each a day after the row below. */
export function insertDays(): void {
    run(() => {
        const sheet = recordSheet();
        const dates = withLock(() => {
            const dateColumn = findColumns(sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0] ?? []).date;
            const dates = planInsertedDates(sheet.getRange(topDayRow + 1, dateColumn).getValue() as CellValue);
            sheet.insertRowsAfter(topDayRow, insertedDayCount);
            sheet.getRange(topDayRow, dateColumn, dates.length, 1).setValues(dates.map(date => [date]));
            return dates;
        });
        const newest = dates[0];
        const oldest = dates[dates.length - 1];
        if (newest && oldest) {
            SpreadsheetApp.getActiveSpreadsheet().toast(`已插入 ${insertedDayCount} 天，第 ${topDayRow} 列起是 ${formatDate(newest)}–${formatDate(oldest)}。`);
        }
    });
}

/**
 * Summarizes the days since the previous summary into the day after the newest 入睡 (see
 * README), after the user confirms.
 */
export function summarizeRecords(): void {
    run(() => {
        const ui = SpreadsheetApp.getUi();
        const sheet = recordSheet();
        const plan = planSummary(readSnapshot(sheet));
        if (ui.alert('總結記錄', describeSummary(plan), ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) {
            return;
        }

        withLock(() => {
            if (!samePlan(plan, planSummary(readSnapshot(sheet)))) {
                throw new RecordError('確認框開著時記錄有變動，沒有總結，請再總結一次。');
            }
            const { columns, summaryRow, previousSummaryRow, newestDayRow } = plan;
            sheet.getRange(summaryRow, columns.averageSnack).setValue(plan.averageSnack);
            sheet.getRange(summaryRow, columns.averageSleep).setValue(plan.averageSleep);
            sheet.getRange(summaryRow, columns.note).setValue(plan.note);
            sheet.getRange(previousSummaryRow, columns.snack).clearContent();
            sheet.getRange(previousSummaryRow, columns.sleep).clearContent();
            const deleted = deletedRowCount(plan);
            if (deleted) {
                sheet.deleteRows(newestDayRow, deleted);
            }
            // After deleting, so the formula refers to P, which now sits right below.
            sheet.getRange(summaryRow, columns.interval).setFormula(intervalFormula(plan));
        });

        sheet.activate();
        sheet.getRange(`${plan.summaryRow}:${plan.summaryRow}`).activate();
        SpreadsheetApp.getActiveSpreadsheet().toast(`已總結到第 ${plan.summaryRow} 列（${formatDate(plan.summaryDate)}）。`);
    });
}
