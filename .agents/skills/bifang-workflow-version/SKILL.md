---
name: bifang-workflow-version
description: 根据已合入的需求、缺陷和重构计算发布版本，核对各适配器的权威版本和发布镜像。
---

# 项目版本与镜像

通过 `version.project` 加载本 Skill。使用 `node scripts/harness.mjs discover --query "版本管理" --pack version` 查找入口。

用 `version --root <项目根>` 读取各已选适配器的版本来源。从 Workspace 根执行时加 `--project <ID>`。按适配器定位实际 Cargo 成员、前端清单、Go 生产配置及项目登记的版本镜像。

在干净的主分支运行 `version --root <项目根> --stage <渠道> --next`。查看 `baselineTag`、`changes`、`expectedVersion` 和 `action`。首发使用项目当前版本。后续发布从当前提交可达的本项目最高产品版本标签计算。同版本的多个渠道使用最近的提交作为比较起点。Monorepo 仅统计该成员目录、其集中状态目录、共用 assets 和所消费 framework 库的差异。普通版本标签可直接读取，Harness 自定义标签通过标签提交内的发布上下文核验。

| 上一版本以来的合入差异 | 发布版本 |
| --- | --- |
| 至少一个 feature，可同时包含 fixed 或重构 | minor 增加一次，patch 归零。例如 `1.2.5 → 1.3.0` |
| 至少一个 fixed，其余为 fixed 或重构 | patch 增加一次。例如 `1.2.5 → 1.2.6` |
| 只有重构 | 维持产品版本，结束发布 |
| 相同源版本跨渠道推广且该版本尚未发过目标渠道 | 沿用该产品版本 |

minor 和 patch 均取 0 到 99。`1.2.99` 修复后为 `1.3.0`，`1.99.99` 修复或新增需求后均为 `2.0.0`。major 上限为 `18446744073709551615`。普通合并从 PR 来源分支或分类提交读取，squash 从分类标题或尾注读取，rebase 与快进从每个提交的 `Bifang-Change-Type` 尾注或 `feat`、`fix`、`refactor` 主题读取。已清理的分支仍可从提交历史复核；Git revert 回滚和最终已无差异的路径从统计中剔除。

发布请求可省略 `version`。Harness 将计算结果同步到所选适配器的版本配置和镜像，在同一次发布提交中归档，之后用 `version --root <项目根> --expect <x.y.z>` 复核。组合项目的各版本来源须一致，各 Workspace 成员独立计算版本。

与 `git.release` 交接时用 `version --stage <test|beta|release>` 读取同一阶段的版本源，核对产品版本和实际提交。Harness 绑定更新日志、门禁选择、标签与发布后动作。应用引用的 `framework/` 库单独记录清单版本与源码摘要，构建及交付从相同布局复核。说明见 [下游生命周期](https://github.com/BFTools3666/bifang-harness/blob/main/README.md#下游生命周期)。

[版本校验脚本](scripts/project-version.mjs) 提供发布版本格式校验与适配器版本汇总。
