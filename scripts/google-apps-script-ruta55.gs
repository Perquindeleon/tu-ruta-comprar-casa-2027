/**
 * Google Apps Script — Tu Ruta 55+ Read-Only Private Bridge
 *
 * Spreadsheet: Tu_Ruta_55_Plus_Master
 * Spreadsheet ID: 1pOsKeO_Axlc3oG7HrL1RqJkV8ddxhosS3Lk9SXwbe5c
 *
 * SETUP INSTRUCTIONS:
 * 1. Open Tu_Ruta_55_Plus_Master -> Extensions -> Apps Script.
 * 2. Paste this file into Code.gs.
 * 3. In Project Settings -> Script Properties, add:
 *    - RUTA55_API_TOKEN = <strong random secret>
 * 4. Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone (protected by RUTA55_API_TOKEN)
 * 5. Save the Web App URL into Cloudflare Pages env: RUTA55_SHEETS_WEBAPP_URL
 *    and the token into: RUTA55_SHEETS_TOKEN
 *
 * SECURITY:
 * - Read-only access. Never modifies the sheet.
 * - Never exposes Pending_Review, Updates, Dashboard, Content, or Immigration.
 * - Strips internal `evidence` column from Sources.
 */

var ALLOWED_TABS = ['Programs', 'Locations', 'Eligibility', 'Funding', 'Homeowners', 'Organizations', 'Sources', 'Coverage'];

function doGet(e) {
  var props = PropertiesService.getScriptProperties();
  var expectedToken = props.getProperty('RUTA55_API_TOKEN');
  var providedToken = (e && e.parameter && e.parameter.token) ? String(e.parameter.token) : '';

  if (!expectedToken || providedToken !== expectedToken) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: 'Unauthorized' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var result = {
    syncedAt: new Date().toISOString(),
  };

  ALLOWED_TABS.forEach(function (tabName) {
    var sheet = ss.getSheetByName(tabName);
    if (!sheet) {
      result[tabName] = [];
      return;
    }
    result[tabName] = readSheetAsObjects(sheet, tabName);
  });

  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function readSheetAsObjects(sheet, tabName) {
  var values = sheet.getDataRange().getValues();
  if (!values || values.length < 2) {
    return [];
  }

  var headers = values[0].map(function (h) {
    return String(h || '').trim();
  });

  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    var obj = {};
    var hasContent = false;

    for (var c = 0; c < headers.length; c++) {
      var key = headers[c];
      if (!key) continue;
      // Never expose internal audit evidence field publicly
      if (tabName === 'Sources' && key === 'evidence') continue;

      var cellVal = row[c];
      if (cellVal instanceof Date) {
        cellVal = Utilities.formatDate(cellVal, 'UTC', 'yyyy-MM-dd');
      }
      var strVal = cellVal === null || cellVal === undefined ? '' : String(cellVal).trim();
      if (strVal !== '') hasContent = true;
      obj[key] = strVal;
    }

    if (hasContent) {
      rows.push(obj);
    }
  }

  return rows;
}
