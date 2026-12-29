const { app, BrowserWindow, Tray, Menu, shell, globalShortcut } = require('electron');
const path = require('path');

const TARGET_URL = 'https://filehelper.weixin.qq.com/';

let mainWindow = null;
let tray = null;

// 单实例:重复启动只唤回已有窗口,不新开一个
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showWindow();
  });

  app.whenReady().then(() => {
    createWindow();
    // 全局快捷键:Alt+B 在显示/隐藏(最小化到托盘)之间切换
    const registered = globalShortcut.register('Alt+B', () => {
      toggleWindow();
    });
    if (!registered) {
      console.warn('[快捷键] Alt+B 注册失败,可能已被其他程序占用');
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 620,
    height: 820,
    minWidth: 420,
    minHeight: 560,
    resizable: true,
    show: false,
    autoHideMenuBar: true,
    title: '微信文件传输助手',
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // 去掉 UA 中的 Electron 标记,避免网页拦截或异常提示
  const ua = mainWindow.webContents.getUserAgent().replace(/Electron\/\S+\s?/g, '');
  mainWindow.webContents.setUserAgent(ua);

  mainWindow.once('ready-to-show', () => {
    showWindow();
  });

  // 最小化不退出:隐藏窗口,保留托盘图标
  mainWindow.on('minimize', (event) => {
    event.preventDefault();
    mainWindow.hide();
  });

  // 外链一律交给系统浏览器打开,不在应用内开新窗口
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  // 加载失败时给出可重试的提示页
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<title>加载失败</title><style>
body{font-family:"Microsoft YaHei",sans-serif;display:flex;align-items:center;justify-content:center;
height:100vh;margin:0;background:#f5f5f5;color:#333;text-align:center;padding:24px;box-sizing:border-box}
button{background:#07c160;color:#fff;border:0;border-radius:6px;padding:10px 24px;font-size:15px;cursor:pointer;margin-top:16px}
small{color:#888}</style></head><body><div>
<h2>无法连接到微信文件传输助手</h2>
<p><small>${errorCode}: ${errorDescription}</small></p>
<p>请检查网络后重试</p>
<button onclick="location.href='${TARGET_URL}'">重新加载</button>
</div></body></html>`;
    mainWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  });

  createTray();
  mainWindow.loadURL(TARGET_URL);
}

function createTray() {
  const iconPath = path.join(__dirname, 'assets', 'tray.ico');
  tray = new Tray(iconPath);
  tray.setToolTip('微信文件传输助手');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '显示窗口', click: showWindow },
    { type: 'separator' },
    { label: '退出', click: () => app.quit() }
  ]));
  tray.on('click', showWindow);
}

function showWindow() {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
  // screen-saver 是 Windows 上最高置顶级别,可压过全屏窗口
  mainWindow.setAlwaysOnTop(true, 'screen-saver');
}

// Alt+B 切换:可见时隐藏到托盘(等同最小化),隐藏时唤回并置顶
function toggleWindow() {
  if (!mainWindow) return;
  if (mainWindow.isVisible() && !mainWindow.isMinimized()) {
    mainWindow.hide();
  } else {
    showWindow();
  }
}

// 点窗口关闭按钮(×)时,最后一个窗口关闭即退出程序
app.on('window-all-closed', () => {
  app.quit();
});

app.on('before-quit', () => {
  if (tray) {
    tray.destroy();
    tray = null;
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
