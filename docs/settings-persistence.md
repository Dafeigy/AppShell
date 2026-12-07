# 设置持久化设计

## 当前实现

- 桌面版将用户设置保存在 Tauri 的应用配置目录下：`development/settings.json` 或 `production/settings.json`。目录由 Tauri 按当前用户和应用标识提供，不写入安装目录，因此升级应用不会覆盖用户设置，也不要求安装目录可写。
- Rust 命令负责读取和写入 JSON。前端启动时先等待读取结果，再创建主界面；文件不存在时使用默认值。解析后的字段会逐项校验，缺失或超出范围的字段回退到默认值。
- 设置修改后将完整设置快照写回文件。前端按顺序排队写入，避免快速拖动滑块时较早的异步写入覆盖较新的值。
- 开发环境和发布环境通过 Rust 构建配置分目录保存：debug 构建使用 `development`，release 构建使用 `production`。开发调试不会污染正式用户配置。
- 浏览器预览模式继续使用 `localStorage`，仅供无 Tauri 容器时开发预览。旧版单独存储的窗口不透明度会在首次读取时迁移。
- API Key 不写入这个 JSON 文件。当前模型配置保存服务商、模型名和 API 地址；需要持久化密钥时，应接入操作系统凭据库，而不是明文保存。

## 配置格式

```json
{
  "schemaVersion": 1,
  "darkMode": false,
  "font": "Geist",
  "fontSize": 14,
  "accent": "#e87846",
  "windowOpacity": 100,
  "modelProvider": "OpenAI 兼容",
  "modelName": "gpt-4.1-mini",
  "baseUrl": "https://api.openai.com/v1",
  "modelConfigured": false
}
```

## 后续发布配置建议

当前 `settings.json` 是每位用户可写的运行时配置，不应随应用升级替换。若需要区分不同发布渠道的初始体验，可在仓库中维护只读默认模板，例如 `settings.defaults.development.json` 与 `settings.defaults.production.json`，由构建配置选择其中一个并打包为资源。首次启动只在用户配置文件不存在时读取模板并复制为用户配置；之后始终以用户配置为准。模板变更只影响新用户，升级时通过 `schemaVersion` 做显式迁移，避免重置已有设置。

发布构建应固定使用 production 模板；本地开发可以使用 development 模板。模板只放非敏感默认项，不放令牌、API Key 或机器相关路径。若发布渠道需要不同默认值，使用明确的构建变量选择模板，并在构建日志中记录模板标识，避免依赖开发机残留文件。
