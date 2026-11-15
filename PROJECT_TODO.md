# 项目待办

> 说明：此文件用于跨会话记录待办事项，功能全部完成后再统一收尾。

## 待最终统一调整

- [ ] **双胎生长曲线页面**
  - 相关文件：`src/components/twin-growth-calc.tsx`、`src/data/twin-curves.ts`、`src/components/growth-chart.tsx`
  - 当前状态：功能已完成并通过验证——默认「中国双胎（Chen 2021）」专属曲线，可切换 6 套曲线标准；EFW 采用「双胎中位数 ÷ 单胎 Hadlock 中位数」推导的逐孕周校正系数（16 周 1.0 → 40 周 0.77）；胎儿 1/2 同图对比、逐项百分位与 Z-score 实时显示；参考文献已汇总到页面底部。
  - 暂缓原因：先完成其余功能，本页留到全部功能做完后再统一调整（视觉、交互、与单胎页对齐）。
  - 恢复时需确认：
    1. 曲线标准选择弹窗样式与单胎页 `growth-calc.tsx` 完全对齐；
    2. 单胎标准在双胎页的「仅供参考」标注是否足够醒目，避免误判 SGA；
    3. EFW 校正系数是否需要换用更大样本量来源或加入双胎专用体重公式；
    4. 图表配色、评估表配色与整体设计规范的一致性复核。

## 进度记录

- ✅ 颈项透明层（NT）：`src/data/nt-curve.ts`、`src/components/nt-chart.tsx`、`src/components/nt-calc.tsx`（Wright 2008 混合模型）
- ✅ 孕妇子宫动脉搏动指数（Uta-PI）：`src/data/uta-pi-curve.ts`、`src/components/uta-pi-chart.tsx`、`src/components/uta-pi-calc.tsx`（Gómez 2008）
- ✅ 胎儿骨骼发育：`src/data/bone-curves.ts`、`src/components/bone-chart.tsx`、`src/components/bone-growth-calc.tsx`（Chitty & Altman 2002 + Hadlock 股骨）
