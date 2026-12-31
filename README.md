# 2027 跨年烟花

中文 · [English](README.en.md)

一场 82 秒的跨年烟花，直接在浏览器里现场算出来。从太空俯冲进吉隆坡，骑着龙穿过双子塔，零点一到，两条龙对撞，炸出 2027。

**[▶ 点这里直接看](https://happynewyear-2027-chewwj.vercel.app/)**（记得开声音）

[![四个画面：太空俯冲、骑龙穿塔、零点对撞、万愿星河](docs/preview.webp)](https://happynewyear-2027-chewwj.vercel.app/)

没有影片，没有图片，没有用任何库。整个作品就是一个 HTML 文件：原生 WebGL2，大约 140 KB 代码，配乐也是用代码合成的。

## 怎么看

打开[在线版](https://happynewyear-2027-chewwj.vercel.app/)，或者下载 [`dist/index.html`](dist/index.html) 双击打开，在线版打不开时可以用这个。浏览器需要支持 WebGL2。

想放一份自己的上网，把 `dist` 文件夹传到任何静态网站托管就可以。

## 送给别人

在链接后面加上名字，名字就会用烟花写在天上：

```
https://happynewyear-2027-chewwj.vercel.app/#to=妈妈
```

片尾有按钮可以直接生成这种链接。名字放在 `#` 后面，浏览器不会把它传给服务器。

如果在 12 月 31 日零点前打开，会多一个「等到零点再放」按钮。按下去后，2027 会按照对方手机的时间，刚好在 00:00:00 炸开。

![横屏画面：骑龙、2027、祝福、福字](docs/stills.jpg)

## 改成你自己的

| 想改什么 | 改哪里 |
| --- | --- |
| 片尾署名 | `src/main.js` 里的 `MAKER` |
| 倒数的成语和所有祝福 | `src/wishes.js` |
| 每一朵烟花、每一段镜头 | `src/show.js` |
| 年份 | `src/main.js` 里的 `NEW_YEAR`，再改 `src/` 里的 `2026` 和 `2027` 字样 |

改完重新打包。只需要 Node，不用安装别的东西：

```
node build.mjs
```

如果改了 `src/show.js` 里的时间，打包前要重新生成配乐，因为音乐跟着同一条时间线走。这一步需要 ffmpeg：

```
node score.mjs
```

## 怎么做到的

- **同一条时间线。** 所有事件只在 `src/show.js` 写一次，画面和音乐都从这里读，所以永远对得上拍。
- **没有记忆的火花。** 每一颗火花的位置只由当前时间算出来，直接在显卡上算。任何一秒都能单独画出来，导出影片也是靠这个。
- **龙。** `src/dragon.js` 用代码生成一整条龙（鳞片、龙角、龙须、爪子），再让它沿着路线弯曲游动。
- **地球。** `src/world.js` 用一串海岸线坐标和城市坐标画出来。
- **万愿星河。** 150 句祝福放在同一张贴图里，一次画完，从镜头旁边飞过去。
- **配乐。** `score.mjs` 逐个采样合成琵琶、战鼓、锣、钢琴和大厅混响，风格致敬琵琶名曲《十面埋伏》。
- **光。** HDR 渲染加泛光，湖面倒影是把整个场景镜像再画一次。

## 导出截图和影片

`lab.mjs` 会开一个隐藏的 Chrome 或 Edge 来渲染：

```
node lab.mjs sheet stills.jpg 540 960 4 24.4,42.4,65,71
node lab.mjs film story.mp4 0 60
```

导出影片需要 ffmpeg；想要有声音，先跑一次 `node score.mjs`。

## 先说清楚

- 在一台 AMD Radeon 核显的笔记本电脑上，504 × 748 的小窗口里大约 60 fps。设备跟不上时，画面会自动降低分辨率。手机上测试得还不多。
- 天际线是简化、重新排列过的马来西亚：双子塔、默迪卡 118、吉隆坡塔、The Exchange 106、马来亚大学的 Dewan Tunku Canselor，还有怡保火车站和石灰岩山。

## 致谢

作者 ChewWJ。灵感来自 cccwinp 的 [flight-to-2027](https://github.com/cccwinp/flight-to-2027)，没有使用该项目的代码或素材。

[MIT License](LICENSE)
