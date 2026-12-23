import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMealCellPatch,
  applySubtaskCellPatch,
  applyTaskCellPatch,
  applyWorkoutCellPatch,
  colIndexToLetter,
  computeMealTotalKcal,
  createNewSpreadsheetMeal,
  createNewSpreadsheetSubtask,
  createNewSpreadsheetTask,
  createNewSpreadsheetWorkout,
  formatCellRef,
  getSpreadsheetColumns,
  parseDelimitedTable,
  parseTasksFromTableText,
  serializeSheetToCsv,
  sortSpreadsheetRows,
} from './scheduleSpreadsheet';
import type { TaskItem } from '../types/platform';

test('spreadsheet column letters and cell references follow Excel A1 notation', () => {
  assert.equal(colIndexToLetter(0), 'A');
  assert.equal(colIndexToLetter(14), 'O');
  assert.equal(colIndexToLetter(26), 'AA');
  assert.equal(formatCellRef(3, 0), 'D1');
  assert.equal(formatCellRef(0, 9), 'A10');

  const cols = getSpreadsheetColumns('tasks', ['Planejamento', 'Estudo']);
  assert.equal(cols.length, 15);
  assert.equal(cols[0].letter, 'A');
  assert.equal(cols[3].key, 'title');
});

test('applyTaskCellPatch updates status, progress, date bounds, and tags consistently', () => {
  const base: TaskItem = createNewSpreadsheetTask([], 'Estudo');
  base.startDate = '2027-02-10';
  base.endDate = '2027-02-15';

  const done = applyTaskCellPatch(base, 'status', 'Concluído');
  assert.equal(done.status, 'Concluído');
  assert.equal(done.progress, 100);

  const clamped = applyTaskCellPatch(base, 'progress', 140);
  assert.equal(clamped.progress, 100);
  assert.equal(clamped.status, 'Concluído');

  const shiftedStart = applyTaskCellPatch(base, 'startDate', '2027-02-20');
  assert.equal(shiftedStart.startDate, '2027-02-20');
  assert.equal(shiftedStart.endDate, '2027-02-20');

  const tagged = applyTaskCellPatch(base, 'tags', 'ENEM, Medicina,  Prioridade ');
  assert.deepEqual(tagged.tags, ['ENEM', 'Medicina', 'Prioridade']);
});

test('subtask, meal, and workout cell patches validate types and compute meal calories', () => {
  const sub = createNewSpreadsheetSubtask([], 'task-1');
  const subDone = applySubtaskCellPatch(sub, 'isCompleted', true);
  assert.equal(subDone.isCompleted, true);
  const subDate = applySubtaskCellPatch(subDone, 'endDate', '2027-03-01');
  assert.equal(subDate.endDate, '2027-03-01');
  assert.equal(subDate.dueDate, '2027-03-01');

  const meal = createNewSpreadsheetMeal('Quarta');
  const updatedMeal = applyMealCellPatch(applyMealCellPatch(meal, 'grams', 250), 'kcalPer100g', 200);
  assert.equal(computeMealTotalKcal(updatedMeal), 500);

  const workout = createNewSpreadsheetWorkout('Sexta');
  const updatedWorkout = applyWorkoutCellPatch(applyWorkoutCellPatch(workout, 'rpe', 15), 'loadKg', 65);
  assert.equal(updatedWorkout.rpe, 10);
  assert.equal(updatedWorkout.loadKg, 65);
});

test('sortSpreadsheetRows orders numerically and alphabetically in both directions', () => {
  const rows = [
    { id: '1', title: 'Zeta', progress: 80 },
    { id: '2', title: 'Alfa', progress: 20 },
    { id: '3', title: 'Beta', progress: 50 },
  ];
  const ascNum = sortSpreadsheetRows(rows, { columnKey: 'progress', direction: 'asc' }, (r, k) => r[k as keyof typeof r]);
  assert.deepEqual(
    ascNum.map((r) => r.id),
    ['2', '3', '1'],
  );
  const descTitle = sortSpreadsheetRows(rows, { columnKey: 'title', direction: 'desc' }, (r, k) => r[k as keyof typeof r]);
  assert.deepEqual(
    descTitle.map((r) => r.id),
    ['1', '3', '2'],
  );
});

test('CSV/TSV serialization and parsing support Excel paste, quoted commas, and full task import', () => {
  const csv = serializeSheetToCsv(['EAP', 'Título'], [['1.1', 'Revisar "ENEM", Biologia']]);
  assert.equal(csv.startsWith('\uFEFF'), true);
  const parsed = parseDelimitedTable(csv);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[1][1], 'Revisar "ENEM", Biologia');

  const tsvPaste = [
    'EAP\tPilar\tSubtópico\tTítulo\tStatus\tPrioridade\tInício\tTérmino\tHora Ini.\tHora Fim\tProg. %\tResponsável\tOrganização\tLink\tTags',
    '2.1\tEstudo\tFísica\tEstudar Eletromagnetismo\tEm andamento\tAlta\t2027-01-10\t2027-01-14\t08:00\t10:00\t45\tMicael\tMN\thttps://drive.google.com\tENEM, Física',
  ].join('\n');

  const imported = parseTasksFromTableText(tsvPaste, 'Planejamento');
  assert.equal(imported.length, 1);
  assert.equal(imported[0].pillar, 'Estudo');
  assert.equal(imported[0].title, 'Estudar Eletromagnetismo');
  assert.equal(imported[0].status, 'Em andamento');
  assert.equal(imported[0].priority, 'Alta');
  assert.equal(imported[0].progress, 45);
  assert.deepEqual(imported[0].tags, ['ENEM', 'Física']);

  const compactPaste = 'Engenharia\tTestar motor foguete\t2027-03-01\t2027-03-05';
  const importedCompact = parseTasksFromTableText(compactPaste, 'Planejamento');
  assert.equal(importedCompact.length, 1);
  assert.equal(importedCompact[0].pillar, 'Engenharia');
  assert.equal(importedCompact[0].title, 'Testar motor foguete');
  assert.equal(importedCompact[0].startDate, '2027-03-01');
  assert.equal(importedCompact[0].endDate, '2027-03-05');
});
