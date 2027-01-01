# 安装包托管（GitHub Releases）

所有安装包统一通过 **GitHub Releases** 托管，不再放进本目录（Pages 单文件上限 100 MB，Release 附件上限 **2 GiB**）。

## 发布一个新版本

1. 打开仓库 → **Releases** → **Draft a new release**（或直接编辑已建好的草稿 Release）
2. 填标签（如 `hashverify-v2.1.0`）、标题，把安装包拖进附件框
3. 点 **Publish release** 发布
4. 复制附件直链，形如：
   `https://github.com/tangyuan-wan/tangyuan-wan.github.io/releases/download/<标签>/<文件名>`
5. 打开管理后台 `https://tangyuan-wan.github.io/admin.html`，把链接填进对应工具的「安装包下载链接」，勾选「安装包已就绪」，保存即可

超过 2 GiB 时用分卷压缩拆成多个附件，更新说明里注明先全部下载再解压。

## 更新版本号与更新 API

`api/update.json`、`api/update/<id>.json` 与站点数据（`assets/data/tools.json`）里的版本、SHA-256、下载链接可用脚本一键更新：

```bash
node scripts/publish-package.js --file "D:\build\hash_verify_compare.exe" --id hashverify --version 2.0.0
```
