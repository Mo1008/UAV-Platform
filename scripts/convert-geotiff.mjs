import fs from "fs";
import os from "os";
import path from "path";
import { spawnSync } from "child_process";

const ROOT = process.cwd();
const RASTER_ROOT = path.join(ROOT, "public", "geo", "raster");
const INDEX_PATH = path.join(RASTER_ROOT, "index.json");

function parseArgs(argv) {
  const options = {
    input: "",
    name: "wuhan-tif",
    minZoom: 10,
    maxZoom: 18,
    alpha: 0.82,
    terrainUrl: "",
  };

  for (let i = 2; i < argv.length; i++) {
    const key = argv[i];
    const value = argv[i + 1];
    if (key === "--input") {
      options.input = value;
      i++;
      continue;
    }
    if (key === "--name") {
      options.name = value;
      i++;
      continue;
    }
    if (key === "--minZoom") {
      options.minZoom = Number(value);
      i++;
      continue;
    }
    if (key === "--maxZoom") {
      options.maxZoom = Number(value);
      i++;
      continue;
    }
    if (key === "--alpha") {
      options.alpha = Number(value);
      i++;
      continue;
    }
    if (key === "--terrainUrl") {
      options.terrainUrl = value;
      i++;
      continue;
    }
  }

  return options;
}

function runCmd(command, args, failMessage) {
  const result = spawnSync(command, args, {
    cwd: ROOT,
    stdio: "pipe",
    encoding: "utf-8",
  });

  if (result.status !== 0) {
    const err = [result.stdout, result.stderr].filter(Boolean).join("\n");
    throw new Error(`${failMessage}\n${err}`);
  }

  return result.stdout || "";
}

function ensureToolExists(command, versionArgs = ["--version"]) {
  const result = spawnSync(command, versionArgs, {
    cwd: ROOT,
    stdio: "pipe",
    encoding: "utf-8",
  });
  if (result.status !== 0) {
    throw new Error(
      `Missing command: ${command}. Please install GDAL and make sure it is in PATH.`,
    );
  }
}

function tryCmd(command, args) {
  const result = spawnSync(command, args, {
    cwd: ROOT,
    stdio: "pipe",
    encoding: "utf-8",
  });
  return result.status === 0;
}

function resolveGdal2TilesRunner() {
  const osgeoPythonCandidates = [
    "D:/OSGeo4W/apps/Python312/python.exe",
    "D:/OSGeo4W/bin/python.exe",
    "C:/OSGeo4W/apps/Python312/python.exe",
    "C:/OSGeo4W/bin/python.exe",
  ].filter((p) => fs.existsSync(p));

  const candidates = [
    {
      label: "gdal2tiles.py",
      command: "gdal2tiles.py",
      argsPrefix: [],
      checkArgs: ["--help"],
    },
    {
      label: "gdal2tiles",
      command: "gdal2tiles",
      argsPrefix: [],
      checkArgs: ["--help"],
    },
    {
      label: "python -m osgeo_utils.gdal2tiles",
      command: "python",
      argsPrefix: ["-m", "osgeo_utils.gdal2tiles"],
      checkArgs: ["-m", "osgeo_utils.gdal2tiles", "--help"],
    },
    {
      label: "py -3 -m osgeo_utils.gdal2tiles",
      command: "py",
      argsPrefix: ["-3", "-m", "osgeo_utils.gdal2tiles"],
      checkArgs: ["-3", "-m", "osgeo_utils.gdal2tiles", "--help"],
    },
    ...osgeoPythonCandidates.map((pythonPath) => ({
      label: `${pythonPath} -m osgeo_utils.gdal2tiles`,
      command: pythonPath,
      argsPrefix: ["-m", "osgeo_utils.gdal2tiles"],
      checkArgs: ["-m", "osgeo_utils.gdal2tiles", "--help"],
    })),
  ];

  for (const candidate of candidates) {
    if (tryCmd(candidate.command, candidate.checkArgs)) {
      return candidate;
    }
  }

  throw new Error(
    "Missing gdal2tiles runner. Tried: gdal2tiles.py, gdal2tiles, python -m osgeo_utils.gdal2tiles, py -3 -m osgeo_utils.gdal2tiles.",
  );
}

function normalizePublicPath(inputPath) {
  return `/${inputPath.replace(/\\/g, "/").replace(/^\/+/, "")}`;
}

function readBoundsFromGdalInfo(tifPath) {
  const output = runCmd(
    "gdalinfo",
    ["-json", tifPath],
    "Failed to get tif metadata via gdalinfo.",
  );
  const info = JSON.parse(output);
  const coords = info?.cornerCoordinates;
  if (!coords) return null;

  const upperLeft = coords.upperLeft;
  const lowerRight = coords.lowerRight;
  if (!upperLeft || !lowerRight) return null;

  const west = Number(upperLeft[0]);
  const north = Number(upperLeft[1]);
  const east = Number(lowerRight[0]);
  const south = Number(lowerRight[1]);

  if ([west, south, east, north].some((n) => Number.isNaN(n))) return null;
  return [west, south, east, north];
}

function readNoDataFromGdalInfo(tifPath) {
  const output = runCmd(
    "gdalinfo",
    ["-json", tifPath],
    "Failed to get tif metadata via gdalinfo.",
  );
  const info = JSON.parse(output);
  const value = info?.bands?.[0]?.noDataValue;
  return Number.isFinite(value) ? Number(value) : null;
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
}

function loadExistingIndex() {
  if (!fs.existsSync(INDEX_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(INDEX_PATH, "utf-8"));
  } catch {
    return {};
  }
}

function writeIndex(indexData) {
  ensureDir(path.dirname(INDEX_PATH));
  fs.writeFileSync(INDEX_PATH, JSON.stringify(indexData, null, 2));
}

function printUsage() {
  console.log("GeoTIFF to Cesium raster tiles");
  console.log("Usage:");
  console.log(
    "  node scripts/convert-geotiff.mjs --input <path/to/file.tif> --name <layer-name> [--minZoom 10 --maxZoom 18 --alpha 0.82 --terrainUrl /geo/raster/terrain/<name>/]",
  );
}

async function main() {
  const options = parseArgs(process.argv);

  if (!options.input) {
    printUsage();
    throw new Error("Missing required argument: --input");
  }

  if (!Number.isFinite(options.minZoom) || !Number.isFinite(options.maxZoom)) {
    throw new Error("Invalid zoom range.");
  }

  const inputPath = path.isAbsolute(options.input)
    ? options.input
    : path.join(ROOT, options.input);

  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input tif does not exist: ${inputPath}`);
  }

  ensureToolExists("gdalwarp");
  ensureToolExists("gdalinfo");
  const gdal2TilesRunner = resolveGdal2TilesRunner();

  ensureDir(path.join(RASTER_ROOT, "imagery"));
  ensureDir(path.join(RASTER_ROOT, "terrain"));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "geotiff-convert-"));
  const wgs84Tif = path.join(tmpDir, `${options.name}-epsg4326.tif`);
  const sourceNoData = readNoDataFromGdalInfo(inputPath);

  console.log("[1/4] Reprojecting tif to EPSG:4326...");
  const gdalWarpArgs = ["-overwrite", "-multi", "-r", "near"];
  if (Number.isFinite(sourceNoData)) {
    gdalWarpArgs.push(
      "-srcnodata",
      String(sourceNoData),
      "-dstnodata",
      String(sourceNoData),
    );
  }
  gdalWarpArgs.push("-t_srs", "EPSG:4326", inputPath, wgs84Tif);

  runCmd("gdalwarp", gdalWarpArgs, "gdalwarp failed.");

  const tileOutputDir = path.join(RASTER_ROOT, "imagery", options.name);
  ensureDir(tileOutputDir);

  console.log("[2/4] Generating XYZ png tiles...");
  const gdal2tilesArgs = [
    ...gdal2TilesRunner.argsPrefix,
    "--xyz",
    "-p",
    "mercator",
    "-r",
    "near",
    "-w",
    "none",
    "-z",
    `${options.minZoom}-${options.maxZoom}`,
  ];
  if (Number.isFinite(sourceNoData)) {
    gdal2tilesArgs.push("-a", String(sourceNoData));
  }
  gdal2tilesArgs.push(wgs84Tif, tileOutputDir);

  runCmd(
    gdal2TilesRunner.command,
    gdal2tilesArgs,
    `${gdal2TilesRunner.label} failed.`,
  );

  console.log("[3/4] Reading raster bounds...");
  const bounds = readBoundsFromGdalInfo(wgs84Tif);

  const imageryRoot = normalizePublicPath(
    path.relative(path.join(ROOT, "public"), tileOutputDir),
  );
  const existing = loadExistingIndex();

  const nextIndex = {
    version: 1,
    source: "GeoTIFF offline pipeline",
    updatedAt: new Date().toISOString(),
    ...existing,
    imagery: {
      available: true,
      enabledByDefault: false,
      label: options.name,
      credit: "Local GeoTIFF",
      renderMode: existing?.imagery?.renderMode || "binary-mask",
      maskThreshold: Number.isFinite(existing?.imagery?.maskThreshold)
        ? existing.imagery.maskThreshold
        : 0,
      maskInvert: existing?.imagery?.maskInvert ?? true,
      maskNoDataValue: Number.isFinite(existing?.imagery?.maskNoDataValue)
        ? existing.imagery.maskNoDataValue
        : sourceNoData,
      maskOpacity: Number.isFinite(existing?.imagery?.maskOpacity)
        ? existing.imagery.maskOpacity
        : 255,
      maskColor: existing?.imagery?.maskColor || "#00ff00",
      tilingScheme: "webmercator",
      minimumLevel: options.minZoom,
      maximumLevel: options.maxZoom,
      alpha: Number.isFinite(options.alpha) ? options.alpha : 0.82,
      urlTemplate: `${imageryRoot}/{z}/{x}/{y}.png`,
      bounds: bounds || existing?.imagery?.bounds || [113.7, 30.1, 114.8, 31.0],
    },
    terrain: {
      available:
        options.terrainUrl.trim().length > 0 ||
        existing?.terrain?.available === true,
      enabledByDefault: false,
      url:
        options.terrainUrl ||
        existing?.terrain?.url ||
        "/geo/raster/terrain/wuhan-dem/",
      note: "Place Cesium terrain tiles here or set --terrainUrl.",
    },
  };

  console.log("[4/4] Writing raster index config...");
  writeIndex(nextIndex);

  fs.rmSync(tmpDir, { recursive: true, force: true });

  console.log("Done.");
  console.log(`Imagery tiles: ${tileOutputDir}`);
  console.log(`Raster config: ${INDEX_PATH}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
