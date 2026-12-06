# GrokBot vendor integration

Upstream: https://github.com/Edge-HH/GrokBot_in_DeepseekHerness at commit 70cf298b3e187dfda96253d8da6ed657f19adb07, MIT (Edge-HH). Original SVG paths and expressions: https://github.com/zhulin025/LaoA-GrokBot, MIT (老A玩AI). See LICENSE and THIRD_PARTY_NOTICES.md.

Vendored source: pet.tsx, data.ts, expressions.json, pet.module.css. Evera changes: replace DeepSeek Harness store types and timer lifecycle; use actual provider total tokens without assumed prices; default audio and notifications off and honor switches; theme tokens, keyboard controls, responsive placement, reduced-motion handling, and original renderer exports for dock mode. No upstream runtime dependencies installed. The expression JSON is unchanged.
