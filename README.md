# 掌心签

[打开网站](https://baiyang5555.github.io/zhangxinqian/)

星月主题的静态网页。浏览器端自动定位手掌、校正方向、分割三条掌纹，支持手绘标记、中医识穴及不含原图的签文长图。相机需使用 HTTPS 或 localhost。整站无账号和后端。

- 照片、关键点、描线和文字报告仅保存在当前页面的内存中。模型缓存只含公开静态文件。
- 第一次自动识别下载约 17.6 MB。下载期间可以直接切换到手动描线。解读示例使用 AI 生成的手图及此模型预先计算的轨迹。
- 手相、掌型、五行签语为民俗主题创作。照片光照、手势和清晰度会影响结果。请勿将其用于判断体质、疾病、寿命、职业或财务决策。

## 维护

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，浏览器打开 http://127.0.0.1:8000/ 。请通过静态服务访问，以便加载模块。GitHub Pages 从 main 根目录发布。改域名时需同步更换应用、元数据及二维码中的站点地址。

- `app.js` 管理相机、选图、交互图谱、报告和签图。
- `worker.js` 只读同源模型文件。每个模型独立 gzip 压缩后按顺序切成 1,350,000 字节的片段。若更新模型，请同步更新缓存版本与 `weights.js`。
- `vision.js` 在设备上进行掌部定位、关键点校正和掌纹分割。 `readings.js` 保存标记解释、签语及穴位资料。
- [依赖及资料来源](./credits.html) 与 [许可证](./vendor/) 随项目保留。ONNX 模型来自 [Palm Line Reader](https://github.com/samuelwbarber/palm-line-reader/tree/bc48939f4deee6d8ff842bfde499396dab9c4830) 及 [OpenCV Zoo](https://github.com/opencv/opencv_zoo/tree/48b10fa505aeb51fbd127fc60a5c660040e823b7/models)，权重未经修改。
