# 毕方项目版本管理 Skill

`version.project` 从 Git 中已合入的变更计算版本建议，并核对同一项目的各适配器版本。所选平台的适配器负责读取自己的权威配置与版本镜像。源码发布使用远端主分支中已提交的实际版本。各 Workspace 成员可以独立发布。

从 Harness 目录运行，`--packs-dir` 指向同时包含 Harness 和能力包的上级目录。

```sh
node scripts/harness.mjs discover --packs-dir .. --query "版本管理" --pack version
node scripts/harness.mjs version --packs-dir .. --root /path/to/workspace --project portal --stage beta --next
```

独立使用时，从 [.agents/skills/bifang-workflow-version/SKILL.md](.agents/skills/bifang-workflow-version/SKILL.md) 读取版本准备和复核步骤。`--next` 显示基准标签、差异类型、建议外部版本和 `buildNumberIncrement`。一个或多个 feature 推进一次 minor 并将 patch 归零，只有 fixed 或 fixed 与重构并存时推进一次 patch。纯重构保持版本。外部版本任意一段变化时，实际构建号在上一个已发布构建号上恰好加 `1`，两者随同一个 PR 合入。

```sh
node --test
```
