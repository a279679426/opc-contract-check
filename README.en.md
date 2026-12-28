# Contract Review for Independent Contractors

[简体中文](README.md) · **English** · [Project details](https://a279679426.github.io/en/opc-contract-check.html) · [Read the guide](https://a279679426.github.io/en/guide-opc-contract-check.html)

## Can I flag pay-when-paid clauses in a Chinese service contract locally?

Check payment, acceptance and termination clauses against the original Chinese service contract. Browser-side rules produce a downloadable TXT report.

Line 10 of the fictional sample triggered `third-party-payment`. Removing only that sentence cleared the flag.

![Sample review with highlighted clauses](docs/preview.png)

## Review the sample contract

Launch the local app with Node.js and npm. The sample contract runs without a model key.

```sh
npm ci
npm run dev
```

At http://127.0.0.1:4329 select “试一份示例合同” to load the sample. Pick a payment issue and compare it with the highlighted passage. Check unresolved items against the text and attachments.

## Usage notes

Files are limited to 15 MB and PDFs to 100 pages. Run OCR on scans first. Confirming deep review sends text to Bailian and may incur charges. Have a qualified professional review consequential terms.

## Files and resources

[src/review.js](src/review.js) · [src/files.js](src/files.js) · [src/deep-review-config.js](src/deep-review-config.js) · [server](server) · [Detailed guide (Chinese)](GUIDE.zh-CN.md)
