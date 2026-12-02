---
name: bifang-workflow-version
description: 根据已合入的需求、缺陷和重构计算版本建议，核对各适配器的权威版本和版本镜像。
---

# 项目版本与镜像

通过 `version.project` 加载本 Skill。使用 `node scripts/harness.mjs discover --query "版本管理" --pack version` 查找入口。

用 `version --root <项目根>` 读取各已选适配器的版本来源。从 Workspace 根执行时加 `--project <ID>`。按适配器定位实际 Cargo 成员、前端清单、Go 生产配置及项目登记的版本镜像。

在已更新的主分支运行 `version --root <项目根> --stage <渠道> --next`。查看 `baselineTag`、`changes`、`expectedVersion` 和 `action`。首发使用项目当前版本。后续建议从当前提交可达的本项目最高产品版本标签计算。同版本的多个渠道使用最近的提交作为比较起点。Monorepo 仅统计该成员目录、其集中状态目录、共用 assets 和所消费 framework 库的差异。建议使用默认发布标签格式，以便后续计算识别版本和渠道。历史自定义标签通过其提交中已有的发布上下文核验。

| 上一版本以来的合入差异 | 建议版本 |
| --- | --- |
| 至少一个 feature，可同时包含 fixed 或重构 | minor 增加一次，patch 归零。例如 `1.2.5 → 1.3.0` |
| 至少一个 fixed，其余为 fixed 或重构 | patch 增加一次。例如 `1.2.5 → 1.2.6` |
| 只有重构 | 维持产品版本 |
| 相同源版本跨渠道推广且该版本尚未发过目标渠道 | 沿用该产品版本 |

minor 和 patch 均取 0 到 99。`1.2.99` 修复后为 `1.3.0`，`1.99.99` 修复或新增需求后均为 `2.0.0`。major 上限为 `18446744073709551615`。普通合并从 PR 来源分支或分类提交读取，squash 从分类标题或尾注读取，rebase 与快进从每个提交的 `Bifang-Change-Type` 尾注或 `feat`、`fix`、`refactor` 主题读取。已清理的分支仍可从提交历史复核；Git revert 回滚和最终已无差异的路径从统计中剔除。

要采用建议版本时，在工作分支更新各适配器的权威版本源和镜像，通过 PR 合入主分支。组合项目的各版本来源须一致，各 Workspace 成员独立维护版本。可用 `version --root <项目根> --expect <x.y.z>` 核对版本。

源码发布读取远端主分支实际提交中对应阶段的版本。发布请求可省略 `version`，显式填写时须等于该提交中的产品版本。发布标签指向该源码提交，构建时从已发布标签的布局读取源码和 `framework/` 库。 [下游生命周期](https://github.com/BFTools3666/bifang-harness/blob/main/README.md#下游生命周期)

[版本校验脚本](scripts/project-version.mjs) 提供发布版本格式校验与适配器版本汇总。
