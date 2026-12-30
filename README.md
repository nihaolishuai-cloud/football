# 全球U25球探 (PitchPulse U25) — 安卓独立 APK 工程

可直接打包为安卓 `.apk` 安装包的完整工程，**完全脱离电脑独立运行**：
- 内置全球 77 名 U25 球员数据库、潜力评估曲线、六维能力雷达图与转会预算规划池（无网也可浏览与测算）。
- **手机独立实时联网**：直接通过 HTTPS 对接 ESPN 全球公开足球实况接口（免 API Key），在手机上随时同步最新球队/转会、球衣号、赛季数据、近期真实比赛、新闻动态，并支持在线搜索与拉取全球 15 大联赛任意球队的 U25 全阵容。
- **安卓原生手势与系统适配**：支持底部原生 5 标签导航栏、实体/手势返回键逐层关闭弹窗、深色/浅色系统状态栏自动联动、原生文件导出与微信/系统分享、原生文件选择器导入 JSON 备份。

---

## 3 分钟云端自动打包 APK（无需在电脑安装 Android Studio）

本工程已内置 GitHub Actions 自动编译脚本（`.github/workflows/build-apk.yml`），按以下 4 步即可拿到可安装的 `.apk`：

1. 在 [GitHub](https://github.com/new) 新建一个仓库（公开或私有均可，例如 `pitchpulse-u25-android`）。
2. 将本文件夹（`u25-football-scout-android`）内的全部文件上传（或 `git push`）到该仓库的 `main` 分支。
   - **注意**：请确保隐藏文件夹 `.github/workflows/build-apk.yml` 一并上传。
3. 打开仓库顶部的 **Actions** 页面，等待约 **2–3 分钟**，直到 `Build PitchPulse U25 Android APK` 显示绿色对勾 ✅。
4. 点进该次构建记录，在底部 **Artifacts** 区域点击 **`PitchPulse-U25-Scout-Android-APK`** 下载压缩包，解压得到 `app-debug.apk`，发送到安卓手机直接点击安装即可！

---

## 后续同步网页版更新

如果您后续修改了电脑版 `u25-football-scout` 里的代码或球员数据，只需右键运行（或在 PowerShell 执行）本目录的 `sync-web-assets.ps1`，即可一键同步最新前端资源到 `app/src/main/assets/www/`，再推送至 GitHub 即可自动生成新版 APK。
