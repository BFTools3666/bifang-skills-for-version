# 毕方项目版本管理 Skill

`version.project` 核对发布版本格式以及同一项目内各适配器读出的版本是否一致。所选平台的适配器负责读取自己的权威配置与版本镜像。各 Workspace 成员可以独立发布。

从 Harness 目录运行，`--packs-dir` 指向同时包含 Harness 和能力包的上级目录。

```sh
node scripts/harness.mjs discover --packs-dir .. --query "版本管理" --pack version
node scripts/harness.mjs version --packs-dir .. --root /path/to/workspace --project portal --stage beta --expect 1.2.3
```

独立使用时，从 [.agents/skills/bifang-workflow-version/SKILL.md](.agents/skills/bifang-workflow-version/SKILL.md) 读取版本准备和复核步骤。该目录的 `scripts/project-version.mjs` 只使用 JavaScript，可校验发布版本和汇总适配器读取的 `{ capability, version }` 结果。

```sh
node --test
```
