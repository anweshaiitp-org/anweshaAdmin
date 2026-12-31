/**
 * Connects this spreadsheet to the website, which adds each contact message as a row, and to the admin portal, which
 * reads the messages and writes a status next to each one.
 *
 * Set up once:
 * 1. In the spreadsheet: Extensions > Apps Script. Replace what is there with this file and save.
 * 2. Project Settings (gear) > Script properties: add CONTACT_SHEET_KEY with the value from the portal's .env.
 * 3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Deploy and allow access.
 * 4. Put the web app address (it ends in /exec) in the .env of the portal and of the website as CONTACT_SHEET_SCRIPT_URL,
 *    with the same CONTACT_SHEET_KEY, and restart both.
 *
 * After changing this file: Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy. The address stays.
 *
 * "Anyone" only means that our servers can reach it: without the key it answers nothing.
 */
const STATUSES = ['New', 'Seen', 'Contacted', 'Resolved', 'Discarded'];
const FIELDS = { time: 'Timestamp', name: 'Name', email: 'Email ID', phone: 'Phone Number', message: 'Description/Issues' };
const ADDED = { status: 'Status', by: 'Updated by', on: 'Updated on' };

function doPost(event) {
  try {
    const input = JSON.parse(event.postData.contents);
    const key = PropertiesService.getScriptProperties().getProperty('CONTACT_SHEET_KEY');
    if (!key || input.key !== key) return answer({ ok: false, code: 'KEY' });
    if (input.action === 'list') return answer({ ok: true, messages: readMessages(openTable()) });
    if (input.action === 'mark') return answer(mark(input));
    if (input.action === 'add') return answer(add(input));
    return answer({ ok: false, code: 'ACTION' });
  } catch (error) {
    console.error(error);
    return answer({ ok: false, code: 'FAILED' });
  }
}

const answer = (body) => ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);

/** The tab with the answers of the form, and where each column is. Works when columns are moved. */
function openTable() {
  for (const sheet of SpreadsheetApp.getActiveSpreadsheet().getSheets()) {
    if (sheet.getLastColumn() === 0) continue;
    const rows = sheet.getDataRange().getValues();
    const heads = rows[0].map((head) => String(head).trim());
    const columns = {};
    Object.entries({ ...FIELDS, ...ADDED }).forEach(([name, head]) => { columns[name] = heads.indexOf(head); });
    if (Object.keys(FIELDS).every((name) => columns[name] >= 0)) return { sheet, rows: rows.slice(1), columns };
  }
  throw new Error('No tab has the columns of the contact form');
}

const iso = (value) => (value instanceof Date ? value.toISOString() : String(value));

/** Made from what the person wrote, so a message is still found after rows are sorted or deleted. */
function idOf(row, columns) {
  const text = JSON.stringify(Object.keys(FIELDS).map((name) => iso(row[columns[name]])));
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8)
    .slice(0, 12).map((byte) => ((byte + 256) % 256).toString(16).padStart(2, '0')).join('');
}

const cell = (row, column) => (column >= 0 ? iso(row[column]).trim() : '');

function present(row, columns) {
  const written = cell(row, columns.status).toLowerCase();
  const message = { id: idOf(row, columns), status: (STATUSES.find((status) => status.toLowerCase() === written) || 'New').toUpperCase() };
  Object.keys(FIELDS).concat('by', 'on').forEach((name) => { message[name] = cell(row, columns[name]); });
  return message;
}

const readMessages = ({ rows, columns }) =>
  rows.filter((row) => cell(row, columns.email) || cell(row, columns.message)).map((row) => present(row, columns));

/** What strangers type must stay text: a leading "=" would run as a formula. */
const asText = (value) => String(value || '').trim().slice(0, 5000).replace(/^(?=[=+\-@'])/, "'");

function add({ name, email, phone, message }) {
  const values = { time: new Date(), name: asText(name), email: asText(email), phone: asText(phone), message: asText(message) };
  if (!values.email || !values.message) return { ok: false, code: 'EMPTY' };
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const { sheet, columns } = openTable();
    const row = Array(sheet.getLastColumn()).fill('');
    Object.entries(values).forEach(([field, value]) => { row[columns[field]] = value; });
    sheet.appendRow(row);
    sheet.getRange(sheet.getLastRow(), columns.time + 1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function mark({ id, status, by }) {
  const word = STATUSES.find((entry) => entry.toUpperCase() === status);
  if (!word) return { ok: false, code: 'STATUS' };
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const { sheet, rows, columns } = openTable();
    const index = rows.findIndex((row) => idOf(row, columns) === id);
    if (index < 0) return { ok: false, code: 'NOT_FOUND' };
    const values = { status: word, by: String(by || '').replace(/^[=+\-@]+/, ''), on: new Date() };
    Object.entries(values).forEach(([name, value]) => {
      if (columns[name] < 0) {
        columns[name] = sheet.getLastColumn();
        sheet.getRange(1, columns[name] + 1).setValue(ADDED[name]).setFontWeight('bold');
      }
      sheet.getRange(index + 2, columns[name] + 1).setValue(value);
      rows[index][columns[name]] = value;
    });
    SpreadsheetApp.flush();
    return { ok: true, message: present(rows[index], columns) };
  } finally {
    lock.releaseLock();
  }
}
