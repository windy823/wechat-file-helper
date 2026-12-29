# 微信文件传输助手（桌面小窗）

一个轻量的 Windows 桌面小窗，用 Electron 打开微信官方文件传输助手网页，方便随时访问。

> **重要说明：** 本项目只是网页容器，不提供独立的文件传输服务，也不是微信官方客户端。使用需要网络，并可能需要登录微信网页；不能离线传输。

## 功能

- 窗口始终置顶
- 点击系统托盘图标可唤回窗口；最小化时隐藏到托盘
- 使用 `Alt+B` 显示或隐藏窗口
- 单实例运行，重复启动时唤回已有窗口
- 页面加载失败时显示错误信息并提供重试按钮
- 外部弹出链接交由系统默认浏览器打开

## 运行

需要 Windows x64、Node.js 和 npm。

```powershell
git clone https://github.com/windy823/wechat-file-helper.git
cd wechat-file-helper
npm ci
npm start
```

应用会加载 `https://filehelper.weixin.qq.com/`。文件传输和账号登录均由该网页服务处理。

## 构建便携版

```powershell
npm run dist
```

Windows x64 便携版会生成在 `dist\微信文件传输助手.exe`。项目目前未配置代码签名，Windows 可能会显示 SmartScreen 或未知发布者提示。

## 技术与安全

- Electron 28
- 页面启用 `contextIsolation`，并关闭 `nodeIntegration`
- 新窗口链接由系统默认浏览器打开

## 商标声明

本项目为非官方第三方项目，与腾讯或微信无关联。微信及相关标识为其各自权利人的商标。

## 许可证

本项目采用 MIT License，详见 [LICENSE](LICENSE)。
