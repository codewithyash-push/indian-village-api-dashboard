const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { prisma } = require('./prisma');
const { logger } = require('./logger');

const DEFAULT_CHUNK_SIZE = Number(process.env.API_IMPORT_CHUNK_SIZE || 1000);

const HEADER_ALIASES = {
  stateCode: ['MDDS STC', 'STATE CODE', 'STC'],
  stateName: ['STATE NAME', 'STATE', 'STATE_NAME'],
  districtCode: ['MDDS DTC', 'DISTRICT CODE', 'DTC'],
  districtName: ['DISTRICT NAME', 'DISTRICT', 'DISTRICT_NAME'],
  subDistrictCode: ['MDDS SUB_DT', 'MDDS SUB DT', 'SUB-DISTRICT CODE', 'SUB DISTRICT CODE', 'SUB_DT'],
  subDistrictName: [
    'SUB-DISTRICT NAME',
    'SUB DISTRICT NAME',
    'SUBDISTRICT NAME',
    'SUB-DISTRICT',
    'SUB DISTRICT',
    'TEHSIL',
    'TALUK',
    'TALUKA',
    'TAHSIL'
  ],
  villageName: ['VILLAGE NAME', 'VILLAGE', 'AREA NAME', 'NAME'],
  villageCode: ['VILLAGE CODE', 'VILLAGE CODE 2011', 'MDDS PLCN', 'PLCN', 'LGD CODE']
};

function normalizeWhitespace(value) {
  return String(value).replace(/\s+/g, ' ').trim();
}

function toTitleCase(value) {
  return normalizeWhitespace(value)
    .toLowerCase()
    .split(/(\s+|-|\/|\(|\))/)
    .map((part) => {
      if (!part || /^[\s\-\/()]+$/.test(part)) {
        return part;
      }

      if (part.length <= 3 && /^(ii|iii|iv|vi|vii|viii|ix|ct|pt)$/.test(part)) {
        return part.toUpperCase();
      }

      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join('')
    .replace(/\bAnd\b/g, 'and')
    .replace(/\bOf\b/g, 'of');
}

function normalizeCode(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  return normalizeWhitespace(value).replace(/\.0$/, '');
}

function safeCellValue(value) {
  if (value === null || value === undefined) {
    return null;
  }

  const text = normalizeWhitespace(value);
  return text ? text : null;
}

function chunk(array, size = DEFAULT_CHUNK_SIZE) {
  const chunks = [];
  for (let index = 0; index < array.length; index += size) {
    chunks.push(array.slice(index, index + size));
  }
  return chunks;
}

function appendFailedRow(logFilePath, payload) {
  fs.mkdirSync(path.dirname(logFilePath), { recursive: true });
  fs.appendFileSync(logFilePath, `${JSON.stringify(payload)}\n`, 'utf8');
}

function detectHeaderRow(rows) {
  for (let rowIndex = 0; rowIndex < Math.min(rows.length, 25); rowIndex += 1) {
    const headerMap = buildHeaderMap(rows[rowIndex]);
    const requiredFields = ['stateName', 'districtName', 'subDistrictName', 'villageName'];

    if (requiredFields.every((field) => Number.isInteger(headerMap[field]))) {
      return { rowIndex, headerMap };
    }
  }

  throw new Error('Unable to detect required header row.');
}

function buildHeaderMap(row) {
  const normalizedHeaders = (row || []).map((cell) =>
    safeCellValue(cell)?.toUpperCase().replace(/\s+/g, ' ') || null
  );

  const headerMap = {};

  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    const index = normalizedHeaders.findIndex((header) => header && aliases.includes(header));
    if (index !== -1) {
      headerMap[field] = index;
    }
  }

  return headerMap;
}

function mapRowToVillageRecord(row, headerMap) {
  const stateName = safeCellValue(row[headerMap.stateName]);
  const stateCode = Number.isInteger(headerMap.stateCode) ? safeCellValue(row[headerMap.stateCode]) : null;
  const districtName = safeCellValue(row[headerMap.districtName]);
  const districtCode = Number.isInteger(headerMap.districtCode) ? safeCellValue(row[headerMap.districtCode]) : null;
  const subDistrictName = safeCellValue(row[headerMap.subDistrictName]);
  const subDistrictCode = Number.isInteger(headerMap.subDistrictCode)
    ? safeCellValue(row[headerMap.subDistrictCode])
    : null;
  const villageName = safeCellValue(row[headerMap.villageName]);
  const villageCode = Number.isInteger(headerMap.villageCode)
    ? safeCellValue(row[headerMap.villageCode])
    : null;

  if (!stateName || !districtName || !subDistrictName || !villageName) {
    return null;
  }

  return {
    stateName: toTitleCase(stateName),
    stateCode: normalizeCode(stateCode),
    districtName: toTitleCase(districtName),
    districtCode: normalizeCode(districtCode),
    subDistrictName: toTitleCase(subDistrictName),
    subDistrictCode: normalizeCode(subDistrictCode),
    villageName: toTitleCase(villageName),
    villageCode: normalizeCode(villageCode)
  };
}

function readWorkbookRows(filePath) {
  const workbook = XLSX.readFile(filePath, {
    cellDates: false,
    dense: true,
    raw: false
  });

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('Workbook does not contain any sheets.');
  }

  return XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName], {
    header: 1,
    defval: null,
    raw: false,
    blankrows: false
  });
}

async function ensureCountry() {
  return prisma.country.upsert({
    where: { code: 'IN' },
    update: { name: 'India' },
    create: { name: 'India', code: 'IN' }
  });
}

async function createStates(records, countryId, chunkSize) {
  const stateMap = new Map();
  for (const record of records) {
    stateMap.set(record.stateCode || record.stateName, {
      name: record.stateName,
      code: record.stateCode,
      countryId
    });
  }
  const uniqueStates = [...stateMap.values()];

  if (uniqueStates.length === 0) {
    return new Map();
  }

  for (const batch of chunk(uniqueStates, chunkSize)) {
    await prisma.state.createMany({
      data: batch,
      skipDuplicates: true
    });
  }

  const states = await prisma.state.findMany({
    where: { countryId, name: { in: uniqueStates.map((entry) => entry.name) } }
  });

  return new Map(states.map((state) => [state.code || state.name, state.id]));
}

async function createDistricts(records, stateIdMap, chunkSize) {
  const districtMap = new Map();

  for (const record of records) {
    const stateId = stateIdMap.get(record.stateCode || record.stateName);
    if (!stateId) {
      continue;
    }

    const key = `${stateId}::${record.districtName}`;
    districtMap.set(key, {
      name: record.districtName,
      code: record.districtCode,
      stateId
    });
  }

  const districtPayload = [...districtMap.values()];
  if (districtPayload.length === 0) {
    return new Map();
  }

  for (const batch of chunk(districtPayload, chunkSize)) {
    await prisma.district.createMany({
      data: batch,
      skipDuplicates: true
    });
  }

  const districtRows = await prisma.district.findMany({
    where: {
      stateId: { in: [...new Set(districtPayload.map((entry) => entry.stateId))] },
      name: { in: [...new Set(districtPayload.map((entry) => entry.name))] }
    }
  });

  return new Map(districtRows.map((district) => [`${district.stateId}::${district.name}`, district.id]));
}

async function createSubDistricts(records, stateIdMap, districtIdMap, chunkSize) {
  const subDistrictMap = new Map();

  for (const record of records) {
    const stateId = stateIdMap.get(record.stateCode || record.stateName);
    const districtId = districtIdMap.get(`${stateId}::${record.districtName}`);
    if (!districtId) {
      continue;
    }

    const key = `${districtId}::${record.subDistrictName}`;
    subDistrictMap.set(key, {
      name: record.subDistrictName,
      code: record.subDistrictCode,
      districtId
    });
  }

  const subDistrictPayload = [...subDistrictMap.values()];
  if (subDistrictPayload.length === 0) {
    return new Map();
  }

  for (const batch of chunk(subDistrictPayload, chunkSize)) {
    await prisma.subDistrict.createMany({
      data: batch,
      skipDuplicates: true
    });
  }

  const rows = await prisma.subDistrict.findMany({
    where: {
      districtId: { in: [...new Set(subDistrictPayload.map((entry) => entry.districtId))] },
      name: { in: [...new Set(subDistrictPayload.map((entry) => entry.name))] }
    }
  });

  return new Map(rows.map((subDistrict) => [`${subDistrict.districtId}::${subDistrict.name}`, subDistrict.id]));
}

async function createVillages(records, stateIdMap, districtIdMap, subDistrictIdMap, chunkSize) {
  const dedupedVillageMap = new Map();

  for (const record of records) {
    const stateId = stateIdMap.get(record.stateCode || record.stateName);
    const districtId = districtIdMap.get(`${stateId}::${record.districtName}`);
    const subDistrictId = subDistrictIdMap.get(`${districtId}::${record.subDistrictName}`);

    if (!subDistrictId) {
      continue;
    }

    const dedupeKey = record.villageCode || `${subDistrictId}::${record.villageName}`;
    dedupedVillageMap.set(dedupeKey, {
      name: record.villageName,
      code: record.villageCode,
      subDistrictId
    });
  }

  const villages = [...dedupedVillageMap.values()];
  for (const batch of chunk(villages, chunkSize)) {
    await prisma.village.createMany({
      data: batch,
      skipDuplicates: true
    });
  }

  return villages.length;
}

async function importVillageDirectory({
  sourceDir,
  chunkSize = DEFAULT_CHUNK_SIZE,
  logFilePath = path.resolve(process.cwd(), 'scripts', 'logs', 'failed-rows.ndjson')
}) {
  const files = fs
    .readdirSync(sourceDir)
    .filter((file) => /\.(xls|xlsx|ods)$/i.test(file))
    .sort((left, right) => left.localeCompare(right));

  const summary = {
    filesProcessed: 0,
    rowsRead: 0,
    rowsImported: 0,
    rowsSkipped: 0
  };

  for (const fileName of files) {
    const filePath = path.join(sourceDir, fileName);
    logger.info({ fileName }, 'Starting import for workbook');

    try {
      const rows = readWorkbookRows(filePath);
      const { rowIndex: headerRowIndex, headerMap } = detectHeaderRow(rows);
      const normalizedRecords = [];

      for (let rowIndex = headerRowIndex + 1; rowIndex < rows.length; rowIndex += 1) {
        summary.rowsRead += 1;

        try {
          const mappedRecord = mapRowToVillageRecord(rows[rowIndex], headerMap);
          if (!mappedRecord) {
            summary.rowsSkipped += 1;
            appendFailedRow(logFilePath, {
              fileName,
              rowNumber: rowIndex + 1,
              reason: 'Missing one or more required values',
              rawRow: rows[rowIndex],
              timestamp: new Date().toISOString()
            });
            continue;
          }

          normalizedRecords.push(mappedRecord);
        } catch (error) {
          summary.rowsSkipped += 1;
          appendFailedRow(logFilePath, {
            fileName,
            rowNumber: rowIndex + 1,
            reason: error.message,
            rawRow: rows[rowIndex],
            timestamp: new Date().toISOString()
          });
        }
      }

      const country = await ensureCountry();
      const stateIdMap = await createStates(normalizedRecords, country.id, chunkSize);
      const districtIdMap = await createDistricts(normalizedRecords, stateIdMap, chunkSize);
      const subDistrictIdMap = await createSubDistricts(
        normalizedRecords,
        stateIdMap,
        districtIdMap,
        chunkSize
      );
      const importedCount = await createVillages(
        normalizedRecords,
        stateIdMap,
        districtIdMap,
        subDistrictIdMap,
        chunkSize
      );

      summary.rowsImported += importedCount;
      summary.filesProcessed += 1;

      logger.info({ fileName, importedCount }, 'Completed workbook import');
    } catch (error) {
      logger.error({ fileName, error: error.message }, 'Workbook import failed, continuing with next file');
      appendFailedRow(logFilePath, {
        fileName,
        rowNumber: null,
        reason: error.message,
        rawRow: null,
        timestamp: new Date().toISOString()
      });
    }
  }

  return summary;
}

module.exports = {
  importVillageDirectory,
  toTitleCase
};
