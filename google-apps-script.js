function doGet(e) {
  var sheetName = e.parameter.sheet;
  var spreadsheetUrl = e.parameter.spreadsheetUrl;
  if (!sheetName) return ContentService.createTextOutput(JSON.stringify({error: "sheet parameter missing"})).setMimeType(ContentService.MimeType.JSON);
  
  var ss;
  try {
    ss = spreadsheetUrl ? SpreadsheetApp.openByUrl(spreadsheetUrl) : SpreadsheetApp.getActiveSpreadsheet();
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({error: "Gagal membuka Spreadsheet: " + err.message})).setMimeType(ContentService.MimeType.JSON);
  }
  
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return ContentService.createTextOutput(JSON.stringify({error: "sheet not found"})).setMimeType(ContentService.MimeType.JSON);
  
  var data = sheet.getDataRange().getValues();
  if (data.length === 0) return ContentService.createTextOutput(JSON.stringify({data: []})).setMimeType(ContentService.MimeType.JSON);

  var loc = findHeaderLocation(data);
  if (!loc) return ContentService.createTextOutput(JSON.stringify({error: "headers not found"})).setMimeType(ContentService.MimeType.JSON);

  var headerIdx = loc.row;
  var idColIdx = loc.col;
  var headers = data[headerIdx];
  var rows = [];
  
  for (var i = headerIdx + 1; i < data.length; i++) {
    var idValue = data[i][idColIdx];
    if (idValue === undefined || idValue === null || idValue.toString().trim() === "") {
      continue;
    }
    
    var obj = {};
    for (var j = idColIdx; j < headers.length; j++) {
      var hName = headers[j];
      if (hName !== undefined && hName !== null && hName.toString().trim() !== "") {
        obj[hName] = data[i][j];
      }
    }
    rows.push(obj);
  }
  
  return ContentService.createTextOutput(JSON.stringify({data: rows})).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var action = body.action;
    var sheetName = body.sheet;
    var spreadsheetUrl = body.spreadsheetUrl;
    
    var ss;
    try {
      ss = spreadsheetUrl ? SpreadsheetApp.openByUrl(spreadsheetUrl) : SpreadsheetApp.getActiveSpreadsheet();
    } catch (err) {
      return ContentService.createTextOutput(JSON.stringify({error: "Gagal membuka Spreadsheet: " + err.message})).setMimeType(ContentService.MimeType.JSON);
    }
    
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      return ContentService.createTextOutput(JSON.stringify({error: "Sheet not found"})).setMimeType(ContentService.MimeType.JSON);
    }
    
    var data = sheet.getDataRange().getValues();
    var loc = findHeaderLocation(data);
    var headerIdx = -1;
    var idColIdx = 0;
    var headers = [];
    
    if (!loc) {
       if (body.data) {
          headers = Object.keys(body.data);
          sheet.appendRow(headers);
          headerIdx = 0;
          idColIdx = 0;
       } else {
          return ContentService.createTextOutput(JSON.stringify({error: "Headers not found and no data provided"})).setMimeType(ContentService.MimeType.JSON);
       }
    } else {
       headerIdx = loc.row;
       idColIdx = loc.col;
       headers = data[headerIdx];
    }

    if (action === 'create') {
      var lastRow = findLastDataRow(data, headerIdx, idColIdx);
      var newRowIdx = lastRow + 1;
      
      for (var j = idColIdx; j < headers.length; j++) {
        var headerName = headers[j];
        if (headerName && body.data[headerName] !== undefined && body.data[headerName] !== null) {
          sheet.getRange(newRowIdx, j + 1).setValue(body.data[headerName]);
        }
      }
      
      return ContentService.createTextOutput(JSON.stringify({success: true, message: "Record created"})).setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === 'update') {
      var idValue = body.id;
      for (var i = headerIdx + 1; i < data.length; i++) {
        if (data[i][idColIdx] == idValue) {
          for (var j = idColIdx; j < headers.length; j++) {
            var headerName = headers[j];
            if (headerName && body.data[headerName] !== undefined && body.data[headerName] !== null) {
              sheet.getRange(i + 1, j + 1).setValue(body.data[headerName]);
            }
          }
          return ContentService.createTextOutput(JSON.stringify({success: true, message: "Record updated"})).setMimeType(ContentService.MimeType.JSON);
        }
      }
      return ContentService.createTextOutput(JSON.stringify({error: "Record not found"})).setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === 'delete') {
      var idValue = body.id;
      for (var i = headerIdx + 1; i < data.length; i++) {
        if (data[i][idColIdx] == idValue) {
          sheet.deleteRow(i + 1);
          return ContentService.createTextOutput(JSON.stringify({success: true, message: "Record deleted"})).setMimeType(ContentService.MimeType.JSON);
        }
      }
      return ContentService.createTextOutput(JSON.stringify({error: "Record not found"})).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(JSON.stringify({error: "Invalid action"})).setMimeType(ContentService.MimeType.JSON);
  } catch(err) {
    return ContentService.createTextOutput(JSON.stringify({error: err.message})).setMimeType(ContentService.MimeType.JSON);
  }
}

function findHeaderLocation(data) {
  for (var i = 0; i < data.length; i++) {
    for (var j = 0; j < data[i].length; j++) {
      var val = String(data[i][j]).toLowerCase().trim();
      if (val === 'id_donatur' || val === 'id_transaksi' || val === 'id_sedekah') {
        return {row: i, col: j};
      }
    }
  }
  return null;
}

function findLastDataRow(data, headerIdx, idColIdx) {
  var lastRow = headerIdx + 1;
  for (var i = headerIdx + 1; i < data.length; i++) {
    var idVal = data[i][idColIdx];
    if (idVal !== undefined && idVal !== null && idVal.toString().trim() !== "") {
      lastRow = i + 1;
    }
  }
  return lastRow;
}
