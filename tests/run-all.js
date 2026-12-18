// Chạy lần lượt mọi tests/test-*.js; thoát mã ≠ 0 nếu có test fail.  →  npm test
const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const files = fs.readdirSync(__dirname).filter((f) => /^test-.*\.js$/.test(f)).sort();
const failed = [];
for (const f of files) {
  console.log(`\n=== ${f} ===`);
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: "inherit" });
  if (r.status !== 0) failed.push(f);
}
console.log(`\n${files.length - failed.length}/${files.length} file test pass`);
if (failed.length) {
  console.log("FAIL:", failed.join(", "));
  process.exit(1);
}
