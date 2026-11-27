---
created: 2026-11-27 18:11:26
updated: 2026-11-27 18:12:50
weight: 0
---

ul 和 ol 的默认样式是什么呢？不同浏览器设置其默认样式又是什么呢？我们来测试一下。

我们测试网页中写上样式：ul{ border:1px solid #000000;}，打开如下图：

![](assets/ul和ol的默认样式/file-8eb1ae52-3b72-4415-a5f7-da008df7906c.png)

从上图看出 Firefox 和 IE、Opera 的不同，怎么会这样？是不是 list-style-position 的值不同？是不是 Firefox 的 ul 和 ol 的 list-style-position 的值是 inside，所以列表符号在 ul 和 ol 是内部，也就是在边框里面；而 IE 和 Opera 的值是 outside，所以列表符号在边框外面。

我们改一下样式表：ul,ol{border:1px solid #000000; list-style-position:outside;}，打开如下图：

![](assets/ul和ol的默认样式/file-203b8aed-716c-4c0a-849e-73787fbc2839.png)

完全没有变化。什么！不用急。

我们再改一下样式表：ul,ol{border:1px solid #000000; list-style-position:inside;}，打开如下图：

![](assets/ul和ol的默认样式/file-29924b76-b352-48a3-b2e4-a7f8ac5264a6.png)

所有列表符号都向右边移动，说明 list-style-position 的值都是 outside。

比较上面三图片：我们改了二次样式表都没能让它们有相同的效果，只知道它们的 list-style-position 的值都是 outside，而 Firefox 浏览器的 ul 和 ol 列表符号一直在边框里面，而 IE 和 Opera 却可以变化，难道没有办法让 Firefox 改变吗？怎样才能做到一样？我们改变一下思路，从…
