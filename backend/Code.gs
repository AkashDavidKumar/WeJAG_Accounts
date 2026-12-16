/**
 * ============================================================================
 * WeJAG Startup Account & Expense Management — Google Apps Script Backend
 * ============================================================================
 *
 * Required Script Properties (Project Settings -> Script Properties):
 *   - ADMIN_PASSCODE   : Passcode for the Admin co-founder (full read/write)
 *   - VIEWER_PASSCODE  : Passcode for the 2 Viewer co-founders (read-only)
 *   - SHEET_ID         : Google Spreadsheet ID
 *   - DRIVE_FOLDER_ID  : Google Drive Folder ID for receipt & proof uploads
 *
 * Deployment:
 *   Deploy -> New deployment -> Web app
 *   Execute as: Me
 *   Who has access: Anyone
 */

// ----------------------------------------------------------------------------
// Configuration & Constants
// ----------------------------------------------------------------------------

var SHEET_NAMES = {
  MEMBERS: 'Members',
  TRANSACTIONS: 'Transactions',
  SETTLEMENTS: 'Settlements',
};

var HEADERS = {
  Members: ['MemberID', 'Name', 'Role'],
  Transactions: [
    'ID',
    'Date',
    'Title',
    'Category',
    'Type',
    'TotalAmount',
    'PaidBy',
    'SplitMode',
    'ShareM1',
    'ShareM2',
    'ShareM3',
    'ReceiptURL',
    'Status',
    'Notes',
    'CreatedAt',
    'UpdatedAt',
  ],
  Settlements: [
    'ID',
    'Date',
    'FromMember',
    'ToMember',
    'Amount',
    'PaymentMode',
    'ProofURL',
    'Status',
    'Notes',
    'CreatedAt',
  ],
};

// ----------------------------------------------------------------------------
// Helpers: Properties, Auth, JSON Response
// ----------------------------------------------------------------------------

function getConfig_() {
  var props = PropertiesService.getScriptProperties();
  return {
    adminPasscode: props.getProperty('ADMIN_PASSCODE') || '',
    viewerPasscode: props.getProperty('VIEWER_PASSCODE') || '',
    sheetId: props.getProperty('SHEET_ID') || '',
    driveFolderId: props.getProperty('DRIVE_FOLDER_ID') || '',
  };
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * Validates the provided passcode/token against Script Properties.
 * Returns 'Admin', 'Viewer', or null if invalid.
 */
function authenticate_(token) {
  if (!token || typeof token !== 'string') return null;
  var cfg = getConfig_();
  if (cfg.adminPasscode && token === cfg.adminPasscode) {
    return 'Admin';
  }
  if (cfg.viewerPasscode && token === cfg.viewerPasscode) {
    return 'Viewer';
  }
  return null;
}

function getSpreadsheet_() {
  var cfg = getConfig_();
  if (!cfg.sheetId) {
    throw new Error('SHEET_ID is not configured in Script Properties.');
  }
  return SpreadsheetApp.openById(cfg.sheetId);
}

// ----------------------------------------------------------------------------
// Auto-Setup Helper
// ----------------------------------------------------------------------------

/**
 * Run this function once from the Apps Script Editor after setting SHEET_ID
 * in Script Properties. It creates the 3 tabs with formatted headers and
 * seeds the 3 default co-founders if the Members sheet is empty.
 */
function setupSheets() {
  var ss = getSpreadsheet_();

  Object.keys(HEADERS).forEach(function (sheetName) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }

    var expectedHeaders = HEADERS[sheetName];
    var firstRow = sheet.getRange(1, 1, 1, expectedHeaders.length).getValues()[0];
    var isHeaderEmpty = firstRow.every(function (cell) {
      return cell === '' || cell === null;
    });

    if (isHeaderEmpty) {
      var headerRange = sheet.getRange(1, 1, 1, expectedHeaders.length);
      headerRange.setValues([expectedHeaders]);
      headerRange.setFontWeight('bold');
      headerRange.setBackground('#1e293b');
      headerRange.setFontColor('#ffffff');
      sheet.setFrozenRows(1);
    }
  });

  // Seed 3 co-founders if Members tab has no data rows
  var membersSheet = ss.getSheetByName(SHEET_NAMES.MEMBERS);
  if (membersSheet.getLastRow() <= 1) {
    membersSheet.getRange(2, 1, 3, 3).setValues([
      ['M1', 'Founder 1', 'Admin'],
      ['M2', 'Founder 2', 'Viewer'],
      ['M3', 'Founder 3', 'Viewer'],
    ]);
  }

  // Remove default "Sheet1" if it exists and is empty
  var defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    ss.deleteSheet(defaultSheet);
  }
}

// ----------------------------------------------------------------------------
// HTTP Entry Points: doGet & doPost
// ----------------------------------------------------------------------------

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = params.action || 'getData';
    var token = params.token || '';

    if (action === 'verifyAuth') {
      var authRole = authenticate_(token);
      if (!authRole) {
        return jsonResponse_({ success: false, error: 'Invalid access passcode.' });
      }
      return jsonResponse_({ success: true, role: authRole });
    }

    var role = authenticate_(token);
    if (!role) {
      return jsonResponse_({ success: false, error: 'Unauthorized: Invalid token.' });
    }

    if (action === 'getData') {
      return jsonResponse_({
        success: true,
        role: role,
        data: fetchAllData_(),
      });
    }

    return jsonResponse_({ success: false, error: 'Unknown GET action: ' + action });
  } catch (err) {
    return jsonResponse_({ success: false, error: err.message || String(err) });
  }
}

/**
 * Handles all mutations and authenticated POST requests.
 * Expects Content-Type: text/plain;charset=utf-8 with JSON body to avoid CORS preflight.
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ success: false, error: 'Missing request body.' });
    }

    var body = JSON.parse(e.postData.contents);
    var action = body.action || '';
    var token = body.token || '';

    // Auth verification endpoint (works via POST too)
    if (action === 'verifyAuth') {
      var verifiedRole = authenticate_(token);
      if (!verifiedRole) {
        return jsonResponse_({ success: false, error: 'Invalid access passcode.' });
      }
      return jsonResponse_({ success: true, role: verifiedRole });
    }

    var role = authenticate_(token);
    if (!role) {
      return jsonResponse_({ success: false, error: 'Unauthorized: Invalid token.' });
    }

    // Read-only action via POST (optional convenience)
    if (action === 'getData') {
      return jsonResponse_({
        success: true,
        role: role,
        data: fetchAllData_(),
      });
    }

    // All write actions require Admin role
    if (role !== 'Admin') {
      return jsonResponse_({
        success: false,
        error: 'Forbidden: Admin passcode required for write operations.',
      });
    }

    // Concurrency protection for all write operations
    var lock = LockService.getScriptLock();
    lock.waitLock(15000);

    try {
      switch (action) {
        case 'addTransaction':
          return jsonResponse_({
            success: true,
            transaction: addTransaction_(body.payload || {}),
          });

        case 'updateTransaction':
          return jsonResponse_({
            success: true,
            transaction: updateTransaction_(body.payload || {}),
          });

        case 'cancelTransaction':
          return jsonResponse_({
            success: true,
            id: cancelTransaction_(body.payload && body.payload.id),
          });

        case 'addSettlement':
          return jsonResponse_({
            success: true,
            settlement: addSettlement_(body.payload || {}),
          });

        case 'cancelSettlement':
          return jsonResponse_({
            success: true,
            id: cancelSettlement_(body.payload && body.payload.id),
          });

        default:
          return jsonResponse_({ success: false, error: 'Unknown POST action: ' + action });
      }
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonResponse_({ success: false, error: err.message || String(err) });
  }
}

// ----------------------------------------------------------------------------
// Data Readers
// ----------------------------------------------------------------------------

function sheetToObjects_(sheet) {
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) return [];

  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0];
  var rows = [];

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var isEmpty = row.every(function (cell) {
      return cell === '' || cell === null;
    });
    if (isEmpty) continue;

    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      var key = headers[j];
      var val = row[j];
      if (val instanceof Date) {
        // Format Date cells as YYYY-MM-DD or ISO string
        if (key === 'Date') {
          val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
        } else {
          val = val.toISOString();
        }
      }
      obj[key] = val;
    }
    rows.push(obj);
  }
  return rows;
}

function fetchAllData_() {
  var ss = getSpreadsheet_();
  var membersSheet = ss.getSheetByName(SHEET_NAMES.MEMBERS);
  var txSheet = ss.getSheetByName(SHEET_NAMES.TRANSACTIONS);
  var settleSheet = ss.getSheetByName(SHEET_NAMES.SETTLEMENTS);

  if (!membersSheet || !txSheet || !settleSheet) {
    throw new Error('Sheets not initialized. Run setupSheets() in Apps Script first.');
  }

  var members = sheetToObjects_(membersSheet);
  var transactions = sheetToObjects_(txSheet).map(function (t) {
    t.TotalAmount = Number(t.TotalAmount) || 0;
    t.ShareM1 = Number(t.ShareM1) || 0;
    t.ShareM2 = Number(t.ShareM2) || 0;
    t.ShareM3 = Number(t.ShareM3) || 0;
    return t;
  });
  var settlements = sheetToObjects_(settleSheet).map(function (s) {
    s.Amount = Number(s.Amount) || 0;
    return s;
  });

  return {
    members: members,
    transactions: transactions,
    settlements: settlements,
  };
}

// ----------------------------------------------------------------------------
// Google Drive Upload Helper
// ----------------------------------------------------------------------------

/**
 * Uploads a base64-encoded file to the configured Google Drive folder,
 * sets "Anyone with the link can view" permissions, and returns the Drive URL.
 */
function saveFileToDrive_(fileObj, prefix) {
  if (!fileObj || !fileObj.base64) return '';

  var cfg = getConfig_();
  if (!cfg.driveFolderId) {
    throw new Error('DRIVE_FOLDER_ID is not configured in Script Properties.');
  }

  var folder = DriveApp.getFolderById(cfg.driveFolderId);
  var rawBase64 = fileObj.base64;
  // Strip data URL prefix if present (e.g. "data:image/png;base64,...")
  if (rawBase64.indexOf(',') !== -1) {
    rawBase64 = rawBase64.split(',')[1];
  }

  var mimeType = fileObj.mimeType || 'application/octet-stream';
  var fileName = (prefix || 'receipt') + '_' + Date.now() + '_' + (fileObj.name || 'file');
  var bytes = Utilities.base64Decode(rawBase64);
  var blob = Utilities.newBlob(bytes, mimeType, fileName);

  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

// ----------------------------------------------------------------------------
// Write Operations (Admin Only, Locked)
// ----------------------------------------------------------------------------

function generateId_(prefix) {
  var randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return prefix + '-' + Date.now().toString(36).toUpperCase() + '-' + randomPart;
}

function addTransaction_(payload) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(SHEET_NAMES.TRANSACTIONS);
  var now = new Date().toISOString();
  var id = generateId_('TX');

  var receiptUrl = payload.receiptUrl || '';
  if (payload.receiptFile && payload.receiptFile.base64) {
    receiptUrl = saveFileToDrive_(payload.receiptFile, id);
  }

  var totalAmount = Number(payload.totalAmount) || 0;
  var splitMode = payload.splitMode === 'Custom' ? 'Custom' : 'Equal';
  var shareM1 = Number(payload.shareM1);
  var shareM2 = Number(payload.shareM2);
  var shareM3 = Number(payload.shareM3);

  if (splitMode === 'Equal') {
    var equalShare = Math.round((totalAmount / 3) * 100) / 100;
    shareM1 = equalShare;
    shareM2 = equalShare;
    shareM3 = Math.round((totalAmount - equalShare * 2) * 100) / 100;
  }

  var row = [
    id,
    payload.date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    payload.title || '',
    payload.category || 'Misc',
    payload.type || 'Expense',
    totalAmount,
    payload.paidBy || '',
    splitMode,
    shareM1,
    shareM2,
    shareM3,
    receiptUrl,
    'Active',
    payload.notes || '',
    now,
    now,
  ];

  sheet.appendRow(row);

  return {
    ID: id,
    Date: row[1],
    Title: row[2],
    Category: row[3],
    Type: row[4],
    TotalAmount: row[5],
    PaidBy: row[6],
    SplitMode: row[7],
    ShareM1: row[8],
    ShareM2: row[9],
    ShareM3: row[10],
    ReceiptURL: row[11],
    Status: row[12],
    Notes: row[13],
    CreatedAt: row[14],
    UpdatedAt: row[15],
  };
}

function updateTransaction_(payload) {
  if (!payload.id) throw new Error('Transaction ID is required.');
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(SHEET_NAMES.TRANSACTIONS);
  var data = sheet.getDataRange().getValues();
  var now = new Date().toISOString();

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(payload.id)) {
      var rowNum = i + 1;
      var receiptUrl = payload.receiptUrl !== undefined ? payload.receiptUrl : data[i][11];
      if (payload.receiptFile && payload.receiptFile.base64) {
        receiptUrl = saveFileToDrive_(payload.receiptFile, payload.id);
      }

      var totalAmount = Number(payload.totalAmount);
      var splitMode = payload.splitMode === 'Custom' ? 'Custom' : 'Equal';
      var shareM1 = Number(payload.shareM1);
      var shareM2 = Number(payload.shareM2);
      var shareM3 = Number(payload.shareM3);

      if (splitMode === 'Equal') {
        var equalShare = Math.round((totalAmount / 3) * 100) / 100;
        shareM1 = equalShare;
        shareM2 = equalShare;
        shareM3 = Math.round((totalAmount - equalShare * 2) * 100) / 100;
      }

      var updatedRow = [
        data[i][0], // ID
        payload.date || data[i][1],
        payload.title || data[i][2],
        payload.category || data[i][3],
        payload.type || data[i][4],
        totalAmount,
        payload.paidBy || data[i][6],
        splitMode,
        shareM1,
        shareM2,
        shareM3,
        receiptUrl,
        data[i][12], // Status preserved
        payload.notes !== undefined ? payload.notes : data[i][13],
        data[i][14], // CreatedAt preserved
        now,
      ];

      sheet.getRange(rowNum, 1, 1, updatedRow.length).setValues([updatedRow]);

      return {
        ID: updatedRow[0],
        Date: updatedRow[1],
        Title: updatedRow[2],
        Category: updatedRow[3],
        Type: updatedRow[4],
        TotalAmount: updatedRow[5],
        PaidBy: updatedRow[6],
        SplitMode: updatedRow[7],
        ShareM1: updatedRow[8],
        ShareM2: updatedRow[9],
        ShareM3: updatedRow[10],
        ReceiptURL: updatedRow[11],
        Status: updatedRow[12],
        Notes: updatedRow[13],
        CreatedAt: updatedRow[14],
        UpdatedAt: updatedRow[15],
      };
    }
  }
  throw new Error('Transaction not found: ' + payload.id);
}

function cancelTransaction_(id) {
  if (!id) throw new Error('Transaction ID is required.');
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(SHEET_NAMES.TRANSACTIONS);
  var data = sheet.getDataRange().getValues();
  var now = new Date().toISOString();

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      var rowNum = i + 1;
      sheet.getRange(rowNum, 13).setValue('Cancelled'); // Status column (M = 13)
      sheet.getRange(rowNum, 16).setValue(now); // UpdatedAt column (P = 16)
      return id;
    }
  }
  throw new Error('Transaction not found: ' + id);
}

function addSettlement_(payload) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(SHEET_NAMES.SETTLEMENTS);
  var now = new Date().toISOString();
  var id = generateId_('STL');

  var proofUrl = payload.proofUrl || '';
  if (payload.proofFile && payload.proofFile.base64) {
    proofUrl = saveFileToDrive_(payload.proofFile, id);
  }

  var row = [
    id,
    payload.date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    payload.fromMember || '',
    payload.toMember || '',
    Number(payload.amount) || 0,
    payload.paymentMode || 'UPI',
    proofUrl,
    'Active',
    payload.notes || '',
    now,
  ];

  sheet.appendRow(row);

  return {
    ID: id,
    Date: row[1],
    FromMember: row[2],
    ToMember: row[3],
    Amount: row[4],
    PaymentMode: row[5],
    ProofURL: row[6],
    Status: row[7],
    Notes: row[8],
    CreatedAt: row[9],
  };
}

function cancelSettlement_(id) {
  if (!id) throw new Error('Settlement ID is required.');
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(SHEET_NAMES.SETTLEMENTS);
  var data = sheet.getDataRange().getValues();

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      var rowNum = i + 1;
      sheet.getRange(rowNum, 8).setValue('Cancelled'); // Status column (H = 8)
      return id;
    }
  }
  throw new Error('Settlement not found: ' + id);
}
