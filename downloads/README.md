# 安装包目录

把 `.exe` / `.zip` / `.msi` 等安装包直接放在这个目录里，线上地址就是：

`https://tangyuan-wan.github.io/downloads/<文件名>`

推荐用一条命令完成「上传文件 + 计算 SHA-256 + 更新版本与 API」：

```bash
node scripts/publish-package.js --file "D:\build\hash_verify_compare.exe" --id hashverify --version 2.0.0 --upload
```

不需要 `--upload` 时只更新本地文件，之后手动推送即可。
