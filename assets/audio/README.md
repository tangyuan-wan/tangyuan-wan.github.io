# 音乐音频目录

把两首歌的音频文件放在这个目录里，然后打开 `assets/js/posts.js`，在 `window.MUSIC` 里给对应曲目的 `audio` 字段填上路径即可：

```js
{
  id: "haishen-yuanqi",
  title: "海神缘起",
  artist: "湯幻月 / 小义学长",
  album: "斗罗大陆2绝世唐门",
  date: "2021-08-16",
  audio: "assets/audio/haishen-yuanqi.mp3"
}
```

说明：

- 支持浏览器可直接播放的格式：mp3、m4a、ogg、wav、flac（推荐 mp3，体积小、兼容好）。
- GitHub 单文件上限 100 MB，建议每首歌控制在 10 MB 以内，页面加载更快。
- `audio` 留空时，播放器显示「音频待上传」，点击播放会给出提示；填好路径并同步后，播放 / 暂停、进度条拖动、上一首 / 下一首、播完自动下一首都会自动生效。
