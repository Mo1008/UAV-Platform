/**
 * 将 hanyang2 目录下的 Shapefile 航路数据转换为 GeoJSON
 * 坐标从 WGS 1984 UTM Zone 49N 转换为 WGS 84 经纬度
 */
import * as shapefile from 'shapefile';
import proj4 from 'proj4';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UTM49N = '+proj=utm +zone=49 +datum=WGS84 +units=m +no_defs';
const WGS84 = '+proj=longlat +datum=WGS84 +no_defs';

const SRC_DIR = path.resolve(__dirname, '..', 'hanyang2');
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'geo', 'routes');

function convertCoords(coords) {
  if (typeof coords[0] === 'number') {
    const [lng, lat] = proj4(UTM49N, WGS84, [coords[0], coords[1]]);
    return coords.length > 2 ? [lng, lat, coords[2]] : [lng, lat];
  }
  return coords.map(convertCoords);
}

async function readShapefile(shpPath, dbfPath) {
  const source = await shapefile.open(shpPath, dbfPath, { encoding: 'utf-8' });
  const features = [];
  while (true) {
    const result = await source.read();
    if (result.done) break;
    const feature = result.value;
    feature.geometry.coordinates = convertCoords(feature.geometry.coordinates);
    features.push(feature);
  }
  return features;
}

async function convertOne(shpPath, dbfPath, name) {
  const features = await readShapefile(shpPath, dbfPath);
  const fc = { type: 'FeatureCollection', name, features };
  const outPath = path.join(OUT_DIR, `${name}.json`);
  fs.writeFileSync(outPath, JSON.stringify(fc));
  console.log(`  [OK] ${name}: ${features.length} features → ${path.basename(outPath)}`);
  return features.length;
}

async function main() {
  console.log('=== Shapefile → GeoJSON 航路数据转换 ===\n');

  const tasks = [];

  // 主航路
  for (const suffix of ['sn', 'we']) {
    const shpFile = path.join(SRC_DIR, `low_altitude_route_${suffix}.shp`);
    const dbfFile = path.join(SRC_DIR, `low_altitude_route_${suffix}.dbf`);
    if (fs.existsSync(shpFile)) {
      tasks.push({ shpFile, dbfFile, name: `main_route_${suffix}` });
    }
  }

  // 分层航路 layer_1 ~ layer_6
  for (let i = 1; i <= 6; i++) {
    const layerDir = path.join(SRC_DIR, `layer_${i}`);
    if (!fs.existsSync(layerDir)) continue;
    const files = fs.readdirSync(layerDir).filter(f => f.endsWith('.shp'));
    for (const f of files) {
      const base = path.basename(f, '.shp');
      tasks.push({
        shpFile: path.join(layerDir, f),
        dbfFile: path.join(layerDir, base + '.dbf'),
        name: `layer${i}_${base}`,
      });
    }
  }

  let total = 0;
  for (const { shpFile, dbfFile, name } of tasks) {
    try {
      total += await convertOne(shpFile, dbfFile, name);
    } catch (err) {
      console.error(`  [FAIL] ${name}: ${err.message}`);
    }
  }

  // 生成索引文件
  const outputFiles = fs.readdirSync(OUT_DIR).filter(f => f.endsWith('.json') && f !== 'index.json');
  const layerHeights = { 1: 100, 2: 200, 3: 400, 4: 500, 5: 700, 6: 800 };
  const dirLabels = { ns: '北→南', sn: '南→北', ew: '东→西', we: '西→东' };
  const layerColors = ['#4FC3F7', '#29B6F6', '#039BE5', '#0277BD', '#01579B', '#002F6C'];

  const index = {
    description: '汉阳低空航路数据',
    crs: 'EPSG:4326 (WGS 84)',
    source: 'hanyang2 Shapefiles (UTM Zone 49N)',
    layers: outputFiles.map(f => {
      const name = f.replace('.json', '');
      if (name.startsWith('main_route')) {
        const dir = name.includes('sn') ? 'sn' : 'we';
        return {
          file: f, name,
          label: `主航路 (${dirLabels[dir]})`,
          color: dir === 'sn' ? '#FF6B35' : '#00D4FF',
          height: 120, type: 'main',
        };
      }
      const match = name.match(/layer(\d+)_l\d+_(\w+)/);
      if (match) {
        const num = parseInt(match[1]);
        const dir = match[2];
        return {
          file: f, name,
          label: `第${num}层 ${dirLabels[dir] || dir} (${layerHeights[num]}m)`,
          color: layerColors[num - 1],
          height: layerHeights[num] || 100,
          type: 'layer', layerNum: num, direction: dir,
        };
      }
      return { file: f, name, label: name, color: '#FFFFFF', height: 100, type: 'unknown' };
    }),
  };

  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(index, null, 2));
  console.log(`\n转换完成！共 ${total} 条航路，${outputFiles.length} 个文件`);
  console.log(`索引文件: ${path.join(OUT_DIR, 'index.json')}`);
}

main().catch(console.error);
