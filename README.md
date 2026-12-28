# 签前看看 · OPC 合同检查

**简体中文** · [English](README.en.md) · [项目详情](https://a279679426.github.io/opc-contract-check.html) · [图文教程](https://a279679426.github.io/guide-opc-contract-check.html)

## 自由职业者怎么在本地找出合同里拖延付尾款的条款？

签中文服务合同前，先把付款、验收和解约条款与原文并排核对。浏览器在本地生成初筛报告，支持下载 TXT。

示例合同第 10 行命中 `third-party-payment`。只删去这一句再跑规则，该项消失。

![示例合同中的风险提示与原文高亮](docs/preview.png)

## 检查示例合同

用 Node.js 和 npm 启动本地服务。试用示例合同无需模型密钥。

```sh
npm ci
npm run dev
```

访问 http://127.0.0.1:4329，点击「试一份示例合同」。打开一条付款风险，右侧原文会标出对应句子。「待确认」项需要回到正文及附件核实。

## 使用说明

单个文件上限 15 MB，PDF 最多 100 页。扫描件先做 OCR。仅在确认深度审查后才发送正文给百炼，可能产生费用。重要条款须由专业人士复核。

## 相关文件

[src/review.js](src/review.js) · [src/files.js](src/files.js) · [src/deep-review-config.js](src/deep-review-config.js) · [server](server) · [详细使用说明](GUIDE.zh-CN.md)
