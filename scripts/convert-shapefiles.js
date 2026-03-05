/**
 * 将 hanyang2 目录下的 Shapefile 航路数据转换为 GeoJSON
 * 坐标从 WGS 1984 UTM Zone 49N 转换为 WGS 84 经纬度
 */
const shp = require('shpjs');
const proj4 = require('proj4');
const fs = require('fs');
const path = require('path');

// UTM Zone 49N → WGS84
const UTM49N = '+proj=utm +zone=49 +datum=WGS84 +units=m +no_defs';
const WGS84 = proj4.WGS84;

const SRC_DIR = path.resolve(__dirname, '..', 'hanyang2');
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'geo', 'routes');

function convertCoords(coords) {
  if (typeof coords[0] === 'number') {
    const [lng, lat] = proj4(UTM49N, WGS84, [coords[0], coords[1]]);
    return coords.length > 2 ? [lng, lat, coords[2]] : [lng, lat];
  }
  return coords.map(convertCoords);
}

function convertGeometry(geometry) {
  return {
    ...geometry,
    coordinates: convertCoords(geometry.coordinates),
  };
}

async function convertShapefile(shpPath, name) {
  const data = fs.readFileSync(shpPath);
  const dbfPath = shpPath.replace('.shp', '.dbf');
  const dbfData = fs.existsSync(dbfPath) ? fs.readFileSync(dbfPath) : undefined;

  const geojson = await shp.parseShp(data, dbfData ? undefined : UTM49N);
  const dbfRecords = dbfData ? await shp.parseDbf(dbfData) : [];

  const features = geojson.map((geo, i) => ({
    type: 'Feature',
    properties: dbfRecords[i] || {},
    geometry: convertGeometry(geo),
  }));

  const fc = {
    type: 'FeatureCollection',
    name,
    features,
  };

  const outPath = path.join(OUT_DIR, `${name}.json`);
  fs.writeFileSync(outPath, JSON.stringify(fc));
  console.log(`  [OK] ${name}: ${features.length} features → ${outPath}`);
  return features.length;
}

async function main() {
  console.log('=== Shapefile → GeoJSON 航路数据转换 ===\n');

  const tasks = [];

  // 1. 主航路
  for (const suffix of ['sn', 'we']) {
    const shpFile = path.join(SRC_DIR, `low_altitude_route_${suffix}.shp`);
    if (fs.existsSync(shpFile)) {
      tasks.push({ shpFile, name: `main_route_${suffix}` });
    }
  }

  // 2. 分层航路 layer_1 ~ layer_6
  for (let i = 1; i <= 6; i++) {
    const layerDir = path.join(SRC_DIR, `layer_${i}`);
    if (!fs.existsSync(layerDir)) continue;

    const files = fs.readdirSync(layerDir).filter(f => f.endsWith('.shp'));
    for (const f of files) {
      const base = path.basename(f, '.shp');
      tasks.push({ shpFile: path.join(layerDir, f), name: `layer${i}_${base}` });
    }
  }

  let total = 0;
  for (const { shpFile, name } of tasks) {
    try {
      total += await convertShapefile(shpFile, name);
    } catch (err) {
      console.error(`  [FAIL] ${name}: ${err.message}`);
    }
  }

  // 生成索引文件
  const outputFiles = fs.readdirSync(OUT_DIR).filter(f => f.endsWith('.json') && f !== 'index.json');
  const index = {
    description: '汉阳低空航路数据',
    crs: 'EPSG:4326 (WGS 84)',
    source: 'hanyang2 Shapefiles (UTM Zone 49N)',
    layers: outputFiles.map(f => {
      const name = f.replace('.json', '');
      let label, color, height;
      if (name.startsWith('main_route')) {
        label = `主航路 (${name.includes('sn') ? '南北向' : '东西向'})`;
        color = name.includes('sn') ? '#FF6B35' : '#00D4FF';
        height = 120;
      } else {
        const match = name.match(/layer(\d+)_l\d+_(\w+)/);
        if (match) {
          const layerNum = parseInt(match[1]);
          const dir = match[2];
          const dirLabels = { ns: '北→南', sn: '南→北', ew: '东→西', we: '西→东' };
          const layerHeights = { 1: 100, 2: 200, 3: 400, 4: 500, 5: 700, 6: 800 };
          label = `第${layerNum}层 ${dirLabels[dir] || dir} (${layerHeights[layerNum] || '?'}m)`;
          color = [
            '#4FC3F7', '#29B6F6', '#039BE5', '#0277BD',
            '#01579B', '#002F6C'
          ][layerNum - 1] || '#FFFFFF';
          height = layerHeights[layerNum] || 100;
        }
      }
      return { file: f, name, label: label || name, color: color || '#FFFFFF', height: height || 100 };
    }),
  };

  fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(index, null, 2));
  console.log(`\n转换完成！共 ${total} 条航路，${outputFiles.length} 个文件`);
  console.log(`索引文件: ${path.join(OUT_DIR, 'index.json')}`);
}

main().catch(console.error);
