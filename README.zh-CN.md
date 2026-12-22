# Noël Atelier · 冬夜相簿

在浏览器中制作发光的 3D 圣诞相片树，搭配祝福文字，导出动态贺卡。所有处理均在本机完成。

[在线创作台](https://chrisbetheking.github.io/noel-atelier/) · [示范视频](https://github.com/Chrisbetheking/noel-atelier/releases/download/v1.2.0/Noel-Atelier-1.2.0-Vertical.mp4) · [English](README.md)

![创作台预览](docs/studio-preview.png)

## 功能

- 四种树型，包括星光、森林冷杉、雪覆松林、水晶幻树，另有四种树顶选项
- 正面、右侧、背面、左侧可分别选择四种布置方式、五类装饰物和五种装饰配色
- 每面可自动分配或手动选择相片，也可将本面设计应用到全部四面
- 六套中英文祝福模板，称呼、署名、标题、日期和祝福均可自行填写或点选建议
- 八套精选色系，支持自定义星光、缎带和氛围颜色
- 相片、装饰物及混合模式，支持旋转和缩放预览
- 本地相片图库、拖放上传，最多选择 12 张
- 中英文切换，各语言文案独立保存
- 横屏、竖屏、方形画面，支持 720p 和 1080p
- 浏览器支持相应编码时可导出 MP4 或 WebM
- 支持循环动态 WebP 和实验性 iPhone 实况照片配对资源导出
- 立体松针、缓慢环绕、完整旋转与固定视角
- 设置和相片保存在浏览器，无需账号或服务端

## 本地启动

需要 Node.js 22.12 或更新版本。

```sh
npm ci
npm run dev
```

打开终端显示的地址。生产构建使用 `npm run build`，通过 `npm run preview` 预览。静态文件位于 `dist/`。

## GitHub Pages

1. Fork 仓库或将代码推送到 GitHub。
2. 在 **Settings → Pages → Build and deployment** 选择 **GitHub Actions**。
3. 在 Actions 中运行 **Deploy Pages**，或推送到 `main`。

工作流会构建并部署 `dist/`。资源采用相对路径，支持项目站点和自定义域名。也可将构建产物部署到其他 HTTPS 静态托管服务。请通过 HTTP 或 HTTPS 访问页面。

## 动态图片与实况

点击「导出作品」，选择「动态 WebP」或「iPhone 实况」。WebP 是 3 秒循环图片。实况导出为包含同名 JPG 和 MOV 的 ZIP，需要支持配对的工具导入。已在 macOS PhotoKit 验证示例配对。iPhone 相册导入和锁屏播放尚待真机验证。

## 视频与隐私

视频在本机渲染和编码。可用格式取决于浏览器和设备，建议使用新版 Chrome 或 Edge。MP4 不可用时可尝试 WebM。导出的视频为静音画面，可在剪辑或发布时添加音乐。实况导入方式与限制见[动态导出说明](docs/MOTION-EXPORT.md)。

图片会缩放后保存在本地浏览器。浏览器或设备清理存储时可能删除这些图片。本项目不会上传用户相片。内置风景插画由项目中的 Canvas 绘制代码生成。

## 开发与测试

```sh
npm run check
npx playwright install chromium
npm run test:e2e
```

检查包含代码规范、单元测试、生产构建，以及浏览器交互、相片持久化和视频编码测试。已有 Chromium 时可通过 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` 指定路径。

如需重新生成竖屏示范视频，安装 ffmpeg 和 Chromium 后，在开发服务器停止时运行 `npm run demo:render -- demo.mp4`。

详见[布置说明](docs/CUSTOMIZATION.md)、[架构](docs/ARCHITECTURE.md)、[贡献指南](CONTRIBUTING.md)与[发布指南](docs/RELEASING.md)。

## 许可证

项目代码与内置插画使用 [MIT](LICENSE)。Three.js 使用 MIT，Mediabunny 使用 MPL-2.0，许可证见 [public/licenses](public/licenses)。用户上传相片的权利归原权利人所有。
