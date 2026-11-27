---
created: 2026-11-27 18:12:58
updated: 2026-11-27 18:13:53
weight: 0
---

大家好，既然找到问题所在，那在这里就开始解决问题。

上次测试了 IE 和 Opera 的显示效果一样，只有 Firefox 的不同，而且不是 list-style-position 的值不同，那我们从 ul 和 ol 边距和补白下手。

我们改下代码：ul,ol{ padding-left: 0px; border: 1px solid #000000; list-style-position: outside; }，打开如下图：

![](assets/ul和ol的默认样式（续）/file-cdd13b10-185d-4389-b1fd-5502a7da00de.png)

这次的列表符号都在边框外面了，不过位置有点不同。

我们再改一下代码：ul,ol{ padding-left: 0px; margin-left:0px; border:1px solid #000000; list-style-position: outside; }，打开如下图：

![](assets/ul和ol的默认样式（续）/file-7ae6ec09-0a39-4c00-a53b-480eb6886f79.png)

成功了，效果都一样，原来是 Firefox 和 IE、Opera 的 ul 和 ol 的边距和补白不同默认值所造成的。现在我们总结一下：

### IE、Opera 的 ul 和 ol 默认样式

ul,ol{ margin-left:40px; list-style-position: outside; }

### Firefox 的 ul 和 ol 默认样式

ul,ol{ padding-left:40px; list-style-position: outside; }

为什么说上面的边距和补白的值是 40px 呢？请参考 HTML4 标签的默认样式列表，因为浏览器也要遵照 HTML 的标准，当然不同产商的浏览器会有一些差距，大同小异。

### 兼容 IE、Opera、Firefox 的 ul 和 ol 默认样式

1. ul,ol{ margin-left:40px; padding-left:0px; list-style-position: inside; }

或者

2. ul,ol{ margin-left:0px; padding-left:40px; list-style-position: outside; }

又或者

3. ul,ol{ margin-left:40px; padding-left:0px; list-style-position: outside; }

然后写到我们的默认样式表中，以后设计网页时更加轻松，不用怕浏览器闹别扭，专心设计好网页。推荐大家用第 3 种代码。为什么呢？
