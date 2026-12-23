# 大懒猫写作插件 SDK（blc-plugin-sdk）

**简体中文** | [English](README.en.md)

大懒猫写作的官方插件 SDK：类型定义、清单 schema 与宿主桥接入口。插件后台与页面通过它和桌面端通信，实际平台能力由宿主桥接提供。

- npm 安装：`npm install blc-plugin-sdk`
- 后台运行环境：Node `>=22.23.3 <23.0.0`
- 接口主版本为 1，按修订递进：修订 1 文档分块导出，修订 2 明暗模式、页面就绪与用户入口声明，修订 3 文稿导航
- 修订 4 提供 OCR 与语音能力契约：`OCRProviderService`、`SpeechProviderService` 与标准字节分块结果
- 修订 5 提供通用文本生成；修订 6 提供结构化 OCR 与独立的 `text.translate` 翻译契约
- 修订 7 插件决定功能入口；修订 8 支持在清单 `icon` 中声明插件图标；修订 9 支持编辑器内联视图与审稿投影
- 许可证：[MIT](LICENSE)

## 快速上手

后台入口 `blc-plugin-sdk` 导出 `definePlugin`：

```ts
import { definePlugin } from 'blc-plugin-sdk'

export default definePlugin(ctx => {
  ctx.commands.register('hello', async (_args, invocation) => {
    invocation.signal.throwIfAborted()
    return { message: '你好，大懒猫写作！' }
  })
  return async () => { /* 释放自己创建的连接、监听器等 */ }
})
```

页面入口 `blc-plugin-sdk/browser` 提供 `connect()`：

```ts
import { connect } from 'blc-plugin-sdk/browser'
const sdk = await connect()
const view = await sdk.context()
```

`package.json` 的 `biglazycat` 字段是插件唯一清单，字段集合受随包提供的 `manifest.schema.json` 约束；完整签名以 `index.d.ts` 与 `browser.d.ts` 为准。从零开始建议直接用官方模板工程 [blc-plugin-template](https://github.com/biglazycat-writer/blc-plugin-template)。

## 包内容

| 导入路径 | 用途 |
| --- | --- |
| `blc-plugin-sdk` | 后台入口：`definePlugin`、`readDocument`、`waitForTask`、`PluginError` 与全部类型定义 |
| `blc-plugin-sdk/browser` | 页面入口：`connect()` 与 `BrowserAPI` 类型 |
| `blc-plugin-sdk/manifest.schema.json` | `biglazycat` 清单的 JSON Schema（draft 2020-12） |

## 核心规则

SDK 的通用 AI 接口由桌面端执行模型调用，复用平台模型配置；插件通过 `ctx.ai.models()` 查询模型，通过 `ctx.ai.generate()` 获取文本结果。请求与响应契约见 [通用 AI 接口](AI.md)。

OCR 与语音提供者在清单的 `contributes.providers` 中声明 `ocr` 或 `speech.tts` v1，并用 `ctx.services.provide()` 注册服务。宿主将其用于 PDF、图片与文章功能；无需打开插件页面。完整开发协议见 [能力提供者接口](CAPABILITIES.md)。

- **命令与任务**：命令返回宿主持有的任务，单次结果小于 1 MiB，大内容由插件自行分段传输；`invocation.signal` 协作取消，`progress()` 报告进度。取消、退出与超时可能留下 `uncertain` 的外部执行结果，不自动重试有副作用的操作。
- **文档读写**：核心文档先 `snapshot`，再携带 `revision`、`draftHash` 与唯一 `operationId` 调用 `apply`；发布与导出场景用 `readDocument`（不可变 Markdown 快照，SHA-256 校验）。
- **凭据**：密钥只放后台 `ctx.credentials`（系统凭据存储），不进清单、源码或页面状态。
- **页面**：状态 `setState` 是最多 64 KiB 的 JSON 检查点；桥接由宿主注入，页面禁止直接导入 Node 模块。

## 开发与发布（本仓库）

```bash
npm ci
npm test            # JS 测试 + 严格 TypeScript 消费者检查
npm pack --dry-run  # 核对 npm 包内容
```

本仓库是公开 SDK 的源码权威；宿主随版本携带经过校验的物理工件。发布流程：创建 GitHub Release（标签 `v` + `package.json` 版本），工作流校验一致后自动发布 npm。

## 相关项目

- 模板工程：[blc-plugin-template](https://github.com/biglazycat-writer/blc-plugin-template) —— 开箱即跑的插件起点
- 参考实现：[blc-export-book](https://github.com/biglazycat-writer/blc-export-book)（排版导出）、[blc-plugin-publish](https://github.com/biglazycat-writer/blc-plugin-publish)（微信公众号发布）
- 帮助中心「插件开发」章节：桌面端内的开发流程与 SDK 接口速查

## 用户功能入口

在 `contributes.features` 声明要展示的功能、支持的位置和对应动作。用户在插件详情中选择使用入口；声明与示例见 [功能入口协议](FEATURES.md)。

## 插件图标

在清单的 `icon` 中声明插件图标，插件页、侧栏入口与插件商店卡片都会显示：

- `tabler:cat`、`lucide:sparkles`：宿主内置图标库中的图标名；
- `assets/logo.png`：随包分发的图片（`.png/.jpg/.jpeg/.webp`，不超过 256 KiB），宿主经 `/plugin-icon/` 提供给主界面；
- `🐱`：不超过 8 个字符的 emoji 或短文本。

声明 `icon` 需要 `minimumApiRevision: 8`；未声明时界面维持拼图占位图标。校验规则与错误码见宿主的 `docs/plugin-contract.md` 修订 8 小节。

## 编辑器内联视图与审稿

`defaultLocation: "editor"` 把页面开在文章编辑器右侧，随文章切换；需要 `minimumApiRevision: 9`。用 `documents.onDidChange` 跟随当前绑定的文稿，`null` 表示编辑器不可用。

`documents.review()` 取当前文稿或选区的审稿投影：`text`、起始 `offset`、`draftHash` 与 `format`。偏移是 UTF-16，相对投影文本，不是 Markdown 源码。

`documents.reviewRange()` 用 `from`、`to`、`expected` 与 `draftHash` 定位原文，可替换为 `replacement`，或传 `agent: true` 交给平台 AI 处理。`draftHash` 不一致时宿主拒绝写入。

## 本机字体

修订 10 的 `ui.listSystemFonts()` 返回本机已安装字体的家族名称，可用于 CSS 和 Canvas。读取失败时返回 `FONT_ENUMERATION_FAILED`；接口不提供字体文件或路径。使用该能力需声明 `minimumApiRevision: 10` 和 `engines.biglazycat: ">=0.4.20"`。
