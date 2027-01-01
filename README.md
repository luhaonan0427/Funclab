# 数视工坊 · FuncLab

[打开在线实验室](https://luhaonan0427.github.io/Funclab/) · [自由绘图](https://luhaonan0427.github.io/Funclab/#plot) · [手机扫码](docs/funclab-qr.png) · [查看发布状态](https://github.com/luhaonan0427/Funclab/actions/workflows/pages.yml)

在「自由绘图」中选择 14 个常用函数之一，或输入 `sin(2x)+x` 按回车。点「研究导数」，将切点调到 0，观察斜率如何接近 3。也可以在函数极限、导数、定积分页直接点「切换函数」。例如在[函数极限](https://luhaonan0427.github.io/Funclab/#limit)选「可去间断」，对比 x 趋近 1 时的左右取样与原式在 1 处的函数值。详见[输入说明与限制](docs/manual.md#自由绘图与切换函数)。

[直接体验正态分布对照](https://luhaonan0427.github.io/Funclab/#normal?v=1&p=0,2,-1,1&r=0,1,-1,1)　保持区间不变，标准差从 1 增至 2，区间概率从 68.27% 降至 38.29%。点「分享实验」把同一组参数和对照发给全班，或打印带有图形、读数和思考题的实验单。

面向课堂演示与课后自学的五个实验，涵盖概率统计、微积分和振动。首页切换频率比，进入利萨如实验观察轨迹与分量波形。打开「实验引导」或「固定对照」，观察参数如何影响图形与数值，完成预测题，再保存一组实验供下次复现。纯前端运行，无需账号、外部 API、数据库或密钥。

![FuncLab 实验目录与动态轨迹预览](docs/preview.png)

[利萨如实验](docs/lissajous.png) · [正态分布对照](docs/comparison.png) · [中点法](docs/integral.png) · [手机视口](docs/mobile.png) · [课堂分享](docs/sharing.png)

## 运行

**在线使用**　打开 [正态分布](https://luhaonan0427.github.io/Funclab/#normal)、[函数极限](https://luhaonan0427.github.io/Funclab/#limit)、[导数](https://luhaonan0427.github.io/Funclab/#derivative) 或 [定积分](https://luhaonan0427.github.io/Funclab/#integral)。普通主题链接只指定页面。「分享实验」生成含当前设置的链接和二维码，接收者可以继续调参。链接不含浏览器中的历史列表。

**课堂离线演示**　解压包含构建产物的预览包后，直接双击 `dist/index.html`。仓库首页的「Download ZIP」下载的是源码，需要按下列步骤构建。根目录的 `index.html` 是开发入口。

**从源码开始**　使用 Node.js 24 LTS、npm 和现代浏览器。首次安装通常需要联网。在项目根目录中运行以下命令。

```sh
npm ci
npm run dev
```

打开终端输出的本地地址，通常是 `http://localhost:5173/`。按 Ctrl+C 停止服务。在 Windows PowerShell 中如果 npm 脚本无法运行，使用 `npm.cmd` 代替 `npm`。

| 命令 | 用途 |
| --- | --- |
| `npm test` | 数学、实验配置和记录的单元及集成测试 |
| `npm run check` | 运行测试、TypeScript 检查并重新生成离线版 |
| `npm run test:ui` | 构建后在断网浏览器中验证交互，优先使用本机 Chrome 或 Edge |
| `npm run build` | 生成 `dist/index.html` 和第三方版权说明 |
| `npm run preview` | 本地预览构建产物 |
| `npm run package` | 在已提交的 Git 工作区中生成源码与离线演示预览包 |

## 四人协作

| 模块 | 入口 | 可以继续扩展的方向 |
| --- | --- | --- |
| 利萨如图形 | [lissajous.ts](src/experiments/lissajous.ts) | 研究相位引起的交点变化并核对周期 |
| 正态分布 | [normal.ts](src/experiments/normal.ts) | 引入模拟抽样，比较直方图和理论密度 |
| 函数极限 | [limit.ts](src/experiments/limit.ts)、[limitLab.ts](src/plot/limitLab.ts) | 用单点改值和阶跃函数区分函数值与左右极限 |
| 导数 | [derivative.ts](src/experiments/derivative.ts) | 对比左右割线与局部线性近似 |
| 定积分 | [integral.ts](src/experiments/integral.ts) | 对比左端点、右端点和中点法的误差 |

每个主题在 `src/math/` 中都有同名计算模块。完成一次改动后先运行 `npm run check`，再提交自己的任务分支。具体分工、交叉复核和贡献证据见[协作记录](docs/team.md)。

合并到 `main` 后，GitHub Actions 自动测试并部署到 GitHub Pages。只有测试与构建均通过，才会发布新版本。详见[部署说明](docs/deployment.md)。

## 目录与配置

```text
src/
  App.tsx          实验切换、对照状态与保存
  components/      目录、实验台、SVG、MathML、控件与练习
  experiments/     实验定义、参数约束、预设和讲解
  math/            纯数学函数
  plot/            自由绘图、函数选择器与自定义微积分实验
  lessons.ts       五组引导任务、解释和拓展思考
  records.ts       本地记录解析
  share.ts         课堂链接编码、解析和校验
  style.css        响应式布局及主题色
tests/             Node 测试及 Playwright 浏览器测试
scripts/           离线许可说明和打包命令
docs/              课程文档、测试记录及演示提纲
vite.config.ts     Vite 单文件构建配置
```

默认不读取环境变量。实验记录保存在当前浏览器，最多 40 条。分享链接指向公开站点，迁移部署时同步修改 `src/share.ts` 中的 `classroom` 和相关测试。开发模式、不同地址和不同离线副本之间不会保证共享记录。实验字段、参数范围和示例在各模块中配置。

## 课程文档

[需求与验收](docs/requirements.md) · [架构与数学实现](docs/design.md) · [用户手册](docs/manual.md) · [测试报告](docs/testing.md) · [部署与打包](docs/deployment.md) · [团队分工](docs/team.md) · [演示稿与提交清单](docs/presentation.md)

## 第三方软件

React、React DOM、Scheduler 和 [qrcode-generator](docs/licenses/qrcode-generator.txt) 使用 MIT 许可证，构建时将版权声明嵌入离线网页并写入 `dist/THIRD_PARTY_NOTICES.txt`。开发工具 Vite、React 插件、vite-plugin-singlefile 和 React 类型声明使用 MIT 许可证，TypeScript、Playwright 使用 Apache-2.0 许可证。完整依赖版本及许可证标识见 [package-lock.json](package-lock.json)。页面使用系统字体与项目自绘的 SVG。
