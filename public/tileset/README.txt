将你的 3DTiles 城市模型文件放在这个目录下。

目录结构应如下：
tileset/
├── tileset.json        ← 入口文件（必须）
├── data/               ← 瓦片数据（.b3dm / .glb / .pnts 等）
│   ├── tile_0_0.b3dm
│   ├── tile_0_1.b3dm
│   └── ...
└── README.txt

== 获取 3DTiles 城市模型的方式 ==

方式一：倾斜摄影数据转换
  - 使用大疆等无人机拍摄倾斜摄影照片
  - 用 ContextCapture / 大疆智图 / ODM 生成三维模型
  - 导出为 3DTiles 格式

方式二：从开放数据平台下载
  - 天地图三维（部分城市有3DTiles）
  - CityGML 开放数据 → 用 FME / py3dtiles 转换为 3DTiles
  - 3DBag (荷兰) https://3dbag.nl/
  - PLATEAU (日本) https://www.geospatial.jp/ckan/dataset/plateau

方式三：从 BIM/CAD 模型转换
  - 将 Revit / SketchUp / 3ds Max 模型导出为 glTF
  - 使用 Cesium ion 上传并自动转换为 3DTiles
  - 或使用 cesium-native-tiler / 3d-tiles-tools 离线转换

方式四：使用 Cesium ion 在线转换
  1. 访问 https://ion.cesium.com/
  2. 上传你的模型文件（支持 glTF, OBJ, FBX, CityGML, KML 等）
  3. Cesium ion 会自动转换为 3DTiles
  4. 获取 asset ID 后在代码中用 Cesium3DTileset.fromIonAssetId() 加载

放入文件后刷新页面即可自动加载。
