# 启动、部署与提交包

在线版由主分支通过测试后自动发布。离线预览包对应打包时的代码，解压后打开 `dist/index.html` 即可。

## 公开网站与自动更新

网站入口为 [https://luhaonan0427.github.io/Funclab/](https://luhaonan0427.github.io/Funclab/)。可分享[首页二维码](funclab-qr.png)，也可以在浏览器中切换主题后复制地址。普通地址指定主题。使用「分享实验」会额外携带本次参数、对照和公式，记录列表仍留在各自的浏览器中。分享地址由 `src/share.ts` 中的 `classroom` 指定，包含末尾斜杠。部署到其他域名时需要更新这一地址与对应的链接测试。

仓库 Settings → Pages 的发布来源为 GitHub Actions。[发布工作流](../.github/workflows/pages.yml) 在 `main` 更新时启动。其他开发分支不会直接上线。

1. 构建任务在 Ubuntu 上使用 Node.js 24 和锁文件安装依赖，执行 `npm run check`，再用 Chrome 对构建产物运行 `node tests/browser.mjs`。
2. 全部通过后，只上传 `dist/` 中的静态文件。独立的部署任务拥有 Pages 发布权限。无需团队成员配置个人令牌。
3. 查看 [Actions 发布记录](https://github.com/luhaonan0427/Funclab/actions/workflows/pages.yml)。若测试失败，线上仍保留上一次成功部署的版本。点开失败步骤查看日志，修复代码后合并到 `main`。遇到临时网络故障，可以在工作流页面选择 Run workflow，分支选择 `main`。
4. 发布完成后用未登录的浏览器打开网站并切换主题。若需要回退，使用 Git 撤销有问题的提交，经复核后合并到 `main` 重新发布。

在其他仓库复用本项目时，需要在对应仓库启用 GitHub Pages 的 GitHub Actions 来源，并替换网址和二维码。

## 开发环境

使用 Node.js 24 LTS、随附的 npm、Git 和现代浏览器。首次在项目根目录执行 `npm ci`，让 npm 按锁文件安装依赖。更新依赖后重新执行。项目没有外部接口配置、密钥文件或数据库脚本。

- 本地开发运行 `npm run dev`，按终端中的地址访问。可用 `npm run dev -- --port 5180` 指定其他端口。
- 用 `npm run check` 验证计算、类型并生成 `dist/`。用 `npm run test:ui` 验证断网浏览器操作。
- UI 测试优先使用系统 Chrome 或 Edge。若都未安装，可在有网络时执行 `npx playwright install chromium --only-shell`。此安装只为浏览器测试服务。若系统浏览器受限，PowerShell 可执行 `$env:BROWSER_CHANNEL="shell"` 后运行 `npm.cmd run test:ui`。

## 离线与静态部署

构建后双击 `dist/index.html`。脚本、样式和图形全部内嵌，无需启动服务器。复制文件时建议一并保留 `THIRD_PARTY_NOTICES.txt`。如浏览器限制本地文件的持久存储，可通过 `npm run preview` 在固定地址打开。演示前验证一次断网操作并准备好未压缩的副本。

也可以在其他静态托管服务上使用 `dist/` 中的文件。主题定位使用网址片段，无需服务器进程或路由重写。更新离线副本需要重新构建。

## 打包

打包命令适用于 Git 克隆的工作区。它先验证并重新构建，然后用 Git 归档当前提交，加入两个离线产物。为确保源码和演示一致，先核对 `git status` 并提交需要交付的变更。不要提交本地账号、密钥或录制时意外暴露的私人信息。

```sh
npm run package
npm run package -- "组号" "组名" "项目名称"
```

第一行生成 `artifacts/FuncLab-preview.zip`，第二行按三个参数生成 `artifacts/组号_组名_项目名称.zip`。使用第二行时替换真实信息，传入的文件名部分不要包含路径分隔符。具名包已有同名文件时先将上一版另存。预览包可重复生成。

两个命令都只生成源码与离线网页的预览包。课程提交时另在同名根目录放入 `video/` 下的真人麦克风录音 MP4、`defense/答辩报告/` 下的报告 PDF、可编辑源文件与演示文稿，补充实际分工和测试记录，再压缩整个根目录。视频须作为文件提交。打包后解压到空目录，先断网双击 `dist/index.html` 完成一次保存和恢复，再按 README 从源码安装和构建。预览包不包含 `node_modules/`、`.git/` 或浏览器个人数据。
