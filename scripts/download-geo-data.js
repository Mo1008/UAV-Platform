/**
 * 从 Overpass API 下载武汉市水域和道路数据，转为 GeoJSON 并保存到 public/geo/
 * 运行方式: node scripts/download-geo-data.js
 */

const fs = require('fs');
const path = require('path');

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const OUTPUT_DIR = path.join(__dirname, '..', 'public', 'geo');

// 武汉市中心区域范围 (south, west, north, east)
const BBOX = '30.40,114.10,30.80,114.55';

// 水域查询（长江、东湖、沙湖等）
const WATER_QUERY = `
[out:json][timeout:60];
(
  way["natural"="water"](${BBOX});
  relation["natural"="water"](${BBOX});
  way["waterway"~"river|canal"](${BBOX});
);
out geom;
`;

// 主要道路查询
const ROAD_QUERY = `
[out:json][timeout:60];
(
  way["highway"~"motorway|trunk|primary|secondary"](${BBOX});
);
out geom;
`;

function osmToGeoJSON(data, type) {
  const features = [];

  for (const element of data.elements) {
    if (!element.geometry && !element.members) continue;

    if (element.type === 'way' && element.geometry) {
      const coords = element.geometry.map(p => [p.lon, p.lat]);
      const isArea = type === 'water' && coords.length > 2 &&
        coords[0][0] === coords[coords.length-1][0] &&
        coords[0][1] === coords[coords.length-1][1];

      features.push({
        type: 'Feature',
        properties: {
          id: element.id,
          name: element.tags?.name || '',
          type: element.tags?.natural || element.tags?.waterway || element.tags?.highway || '',
        },
        geometry: {
          type: isArea ? 'Polygon' : 'LineString',
          coordinates: isArea ? [coords] : coords,
        },
      });
    }

    if (element.type === 'relation' && element.members) {
      for (const member of element.members) {
        if (member.type === 'way' && member.geometry) {
          const coords = member.geometry.map(p => [p.lon, p.lat]);
          const isArea = coords.length > 2 &&
            coords[0][0] === coords[coords.length-1][0] &&
            coords[0][1] === coords[coords.length-1][1];

          features.push({
            type: 'Feature',
            properties: {
              id: element.id,
              name: element.tags?.name || '',
              type: element.tags?.natural || element.tags?.waterway || '',
              role: member.role,
            },
            geometry: {
              type: isArea ? 'Polygon' : 'LineString',
              coordinates: isArea ? [coords] : coords,
            },
          });
        }
      }
    }
  }

  return { type: 'FeatureCollection', features };
}

async function fetchOverpass(query, label) {
  console.log(`正在下载 ${label}...`);
  const resp = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(query),
  });

  if (!resp.ok) {
    throw new Error(`Overpass API 请求失败: ${resp.status} ${resp.statusText}`);
  }

  const data = await resp.json();
  console.log(`${label}: 获取到 ${data.elements.length} 个元素`);
  return data;
}

async function main() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  try {
    // 下载水域数据
    const waterData = await fetchOverpass(WATER_QUERY, '水域');
    const waterGeoJSON = osmToGeoJSON(waterData, 'water');
    const waterPath = path.join(OUTPUT_DIR, 'water.json');
    fs.writeFileSync(waterPath, JSON.stringify(waterGeoJSON));
    console.log(`水域数据已保存: ${waterPath} (${waterGeoJSON.features.length} 个要素)`);

    // 下载道路数据
    const roadData = await fetchOverpass(ROAD_QUERY, '道路');
    const roadGeoJSON = osmToGeoJSON(roadData, 'road');
    const roadPath = path.join(OUTPUT_DIR, 'roads.json');
    fs.writeFileSync(roadPath, JSON.stringify(roadGeoJSON));
    console.log(`道路数据已保存: ${roadPath} (${roadGeoJSON.features.length} 个要素)`);

    console.log('\n✅ 全部下载完成！');
  } catch (err) {
    console.error('❌ 下载失败:', err.message);
    process.exit(1);
  }
}

main();
