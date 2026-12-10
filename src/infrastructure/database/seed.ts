import type { SQLiteDatabase } from 'expo-sqlite';

const cities = [
  { id: 1, name: 'Fortaleza', state: 'CE', country: 'Brasil', timezone: 'America/Fortaleza' },
];

const lines = [
  { id: 1, cityId: 1, externalId: '1', name: 'Linha Sul', color: 'ED1C24', transportType: 'metro' },
  { id: 2, cityId: 1, externalId: '2', name: 'Linha Oeste', color: 'A6CE39', transportType: 'metro' },
  { id: 3, cityId: 1, externalId: '3', name: 'Linha Nordeste', color: '5B54A4', transportType: 'metro' },
  { id: 7, cityId: 1, externalId: '7', name: 'VLT Aeroporto', color: '5B54A4', transportType: 'vlt' },
];

const stations = [
  { externalId: '14', name: 'Padre Cícero', latitude: -3.7457007, longitude: -38.5458588 },
  { externalId: '3', name: 'Porangabussu', latitude: -3.7514799, longitude: -38.55165 },
  { externalId: '4', name: 'Couto Fernandes', latitude: -3.75734, longitude: -38.5575385 },
  { externalId: '20', name: 'Juscelino Kubitscheck', latitude: -3.7662377, longitude: -38.5600252 },
  { externalId: '5', name: 'Parangaba', latitude: -3.775793, longitude: -38.56393718 },
  { externalId: '31', name: 'Parangaba - Nepomuceno', latitude: -3.775791, longitude: -38.563866 },
  { externalId: '29', name: 'Expedicionários', latitude: -3.77154671, longitude: -38.54268156 },
  { externalId: '30', name: 'Montese', latitude: -3.77344561, longitude: -38.55294242 },
  { externalId: '28', name: 'Vila União', latitude: -3.76979909, longitude: -38.53435948 },
  { externalId: '15', name: 'Manoel Sátiro', latitude: -3.79831, longitude: -38.574995 },
  { externalId: '7', name: 'Mondubim', latitude: -3.807521, longitude: -38.577681 },
  { externalId: '16', name: 'Conjunto Esperança', latitude: -3.815911, longitude: -38.584675 },
  { externalId: '17', name: 'Aracapé', latitude: -3.826795, longitude: -38.591791 },
  { externalId: '8', name: 'Alto Alegre', latitude: -3.839574, longitude: -38.600602 },
  { externalId: '9', name: 'Rachel de Queiroz', latitude: -3.851144, longitude: -38.608597 },
  { externalId: '18', name: 'Virgílio Távora', latitude: -3.867451, longitude: -38.620176 },
  { externalId: '19', name: 'Maracanaú', latitude: -3.878139, longitude: -38.625806 },
  { externalId: '10', name: 'Jereissati', latitude: -3.887667, longitude: -38.627024 },
  { externalId: '11', name: 'Carlito Benevides', latitude: -3.894552, longitude: -38.62104 },
  { externalId: '36', name: 'Antônio Bezerra', latitude: -3.734697, longitude: -38.5916287 },
  { externalId: '38', name: 'Padre Andrade', latitude: -3.7299642, longitude: -38.58097 },
  { externalId: '34', name: 'Álvaro Weyne', latitude: -3.720413, longitude: -38.5652726 },
  { externalId: '33', name: 'Moura Brasil', latitude: -3.7192908, longitude: -38.5369844 },
  { externalId: '1', name: 'Chico da Silva', latitude: -3.72022686, longitude: -38.53535444 },
  { externalId: '2', name: 'Benfica', latitude: -3.739176, longitude: -38.539653 },
  { externalId: '12', name: 'José de Alencar', latitude: -3.725894, longitude: -38.532722 },
  { externalId: '13', name: 'São Benedito', latitude: -3.731821, longitude: -38.534755 },
  { externalId: '23', name: 'Papicu', latitude: -3.73871338, longitude: -38.48657736 },
  { externalId: '24', name: 'Antônio Sales', latitude: -3.74892482, longitude: -38.49373211 },
  { externalId: '25', name: 'Pontes Vieira', latitude: -3.75214697, longitude: -38.50054592 },
  { externalId: '26', name: 'São João do Tauape', latitude: -3.76075487, longitude: -38.51251898 },
  { externalId: '27', name: 'Borges de Melo', latitude: -3.76108902, longitude: -38.52893971 },
  { externalId: '21', name: 'Iate', latitude: -3.72064774, longitude: -38.47703286 },
  { externalId: '22', name: 'Mucuripe', latitude: -3.72619055, longitude: -38.48028513 },
  { externalId: '65', name: 'Aeroporto', latitude: -3.780111, longitude: -38.541842 },
  { externalId: '66', name: 'Expedicionários - Aeroporto', latitude: -3.771941, longitude: -38.543699 },
  { externalId: 'vila-pery', name: 'Vila Pery', latitude: -3.784181, longitude: -38.572479 },
];

const southForward = [
  '11', '10', '19', '18', '9', '8', '17', '16', '7', '15', 'vila-pery', '5', '4',
  '3', '2', '13', '12', '1',
];
const southBackward = [...southForward].reverse();
const westForward = ['20', '36', '38', '34', '33'];
const westBackward = [...westForward].reverse();
const northeastForward = ['5', '30', '29', '28', '27', '26', '25', '24', '23', '22', '21'];
const northeastBackward = [...northeastForward].reverse();
const airport = ['66', '65'];
const routeDataVersion = '2026-12-09-corrected-routes';

export async function seedOfficialFortalezaData(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const city of cities) {
      await db.runAsync(
        'INSERT OR IGNORE INTO cities (id, name, state, country, timezone, is_active) VALUES (?, ?, ?, ?, ?, 1)',
        [city.id, city.name, city.state, city.country, city.timezone],
      );
    }

    for (const line of lines) {
      await db.runAsync(
        `INSERT OR IGNORE INTO lines (id, city_id, external_id, name, color, transport_type, operational_status)
         VALUES (?, ?, ?, ?, ?, ?, 'active')`,
        [line.id, line.cityId, line.externalId, line.name, line.color, line.transportType],
      );
    }

    const stationIds = new Map<string, number>();
    for (let index = 0; index < stations.length; index += 1) {
      const station = stations[index];
      const id = index + 1;
      stationIds.set(station.externalId, id);
      await db.runAsync(
        `INSERT INTO stations (id, external_id, name, latitude, longitude, status)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           external_id = excluded.external_id,
           name = excluded.name,
           latitude = excluded.latitude,
           longitude = excluded.longitude,
           status = excluded.status`,
        [id, station.externalId, station.name, station.latitude, station.longitude, 'active'],
      );
    }

    async function insertDirection(lineId: number, directionId: '0' | '1', order: string[]) {
      for (let index = 0; index < order.length; index += 1) {
        const stationId = stationIds.get(order[index]);
        if (!stationId) {
          throw new Error(`Estação não cadastrada: ${order[index]}`);
        }
        await db.runAsync(
          `INSERT OR IGNORE INTO line_stations (line_id, station_id, sequence_order, direction_id, is_active)
           VALUES (?, ?, ?, ?, 1)`,
          [lineId, stationId, index + 1, directionId],
        );
      }
    }

    const routeVersion = await db.getFirstAsync<{ id: number }>(
      'SELECT id FROM data_versions WHERE version = ? LIMIT 1',
      [routeDataVersion],
    );
    if (!routeVersion) {
      await db.runAsync('DELETE FROM line_stations WHERE line_id IN (1, 3)');
      await insertDirection(1, '0', southForward);
      await insertDirection(1, '1', southBackward);
      await insertDirection(3, '0', northeastForward);
      await insertDirection(3, '1', northeastBackward);
      await db.runAsync(
        `INSERT INTO data_versions (source, version, imported_at, checksum, import_status)
         VALUES (?, ?, ?, ?, 'completed')`,
        ['Metrofor + Fortaleza em Mapas', routeDataVersion, new Date().toISOString(), 'corrected-south-northeast-routes'],
      );
    }

    await insertDirection(2, '0', westForward);
    await insertDirection(2, '1', westBackward);
    await insertDirection(7, '0', airport);
    await insertDirection(7, '1', airport);

    await db.runAsync(
      `INSERT OR IGNORE INTO data_versions (source, version, imported_at, checksum, import_status)
       VALUES (?, ?, ?, ?, 'completed')`,
      ['Metrofor GTFS + Fortaleza em Mapas', '2026-11-16-local', new Date().toISOString(), 'validated-local'],
    );
  });
}