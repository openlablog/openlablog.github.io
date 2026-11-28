---
created: 2026-11-28 15:54:06
updated: 2026-11-28 16:19:22
weight: 0
---

设计网页想做到各种浏览器效果一样吗？其实也不难。以下是 HTML4 标签的 CSS 样式表，供大家参考。已经知道 HTML4 标签的默认样式，但是不是每个浏览器的标签默认样式都是一样，那该怎么做。

先把下面的样式保存为文件 defaultcss.css，然后在每个网页中\<head\>\</head\>中调用：\<link rel="stylesheet" href="../../css/defaultcss.css" type="text/css" media="all" /\>，这样就可以统一各种浏览器的 HTML 标签的样式，以后网页只要在一种浏览器中调试如 IE，那其它浏览器效果也一样，不会出现什么“3px”的问题。

原文来自：W3C (http://www.w3.org/TR/CSS21/sample.html)

```css
html,
address,
blockquote,
body,
dd,
div,
dl,
dt,
fieldset,
form,
frame,
frameset,
h1,
h2,
h3,
h4,
h5,
h6,
noframes,
ol,
p,
ul,
center,
dir,
hr,
menu,
pre {
    display: block;
}
li {
    display: list-item;
}
head {
    display: none;
}
table {
    display: table;
}
tr {
    display: table-row;
}
thead {
    display: table-header-group;
}
tbody {
    display: table-row-group;
}
tfoot {
    display: table-footer-group;
}
col {
    display: table-column;
}
colgroup {
    display: table-column-group;
}
td,
th {
    display: table-cell;
}
caption {
    display: table-caption;
}
th {
    font-weight: bolder;
    text-align: center;
}
caption {
    text-align: center;
}
body {
    margin: 8px;
    line-height: 1.12;
}
h1 {
    font-size: 2em;
    margin: 0.67em 0;
}
h2 {
    font-size: 1.5em;
    margin: 0.75em 0;
}
h3 {
    font-size: 1.17em;
    margin: 0.83em 0;
}
h4,
p,
blockquote,
ul,
fieldset,
form,
ol,
dl,
dir,
menu {
    margin: 1.12em 0;
}
h5 {
    font-size: 0.83em;
    margin: 1.5em 0;
}
h6 {
    font-size: 0.75em;
    margin: 1.67em 0;
}
h1,
h2,
h3,
h4,
h5,
h6,
b,
strong {
    font-weight: bolder;
}
blockquote {
    margin-left: 40px;
    margin-right: 40px;
}
i,
cite,
em,
var,
address {
    font-style: italic;
}
pre,
tt,
code,
kbd,
samp {
    font-family: monospace;
}
pre {
    white-space: pre;
}
button,
textarea,
input,
object,
select {
    display: inline-block;
}
big {
    font-size: 1.17em;
}
small,
sub,
sup {
    font-size: 0.83em;
}
sub {
    vertical-align: sub;
}
sup {
    vertical-align: super;
}
table {
    border-spacing: 2px;
}
thead,
tbody,
tfoot {
    vertical-align: middle;
}
td,
th {
    vertical-align: inherit;
}
s,
strike,
del {
    text-decoration: line-through;
}
hr {
    border: 1px inset;
}
ol,
ul,
dir,
menu,
dd {
    margin-left: 40px;
}
ol {
    list-style-type: decimal;
}
ol ul,
ul ol,
ul ul,
ol ol {
    margin-top: 0;
    margin-bottom: 0;
}
u,
ins {
    text-decoration: underline;
}
br:before {
    content: '\A';
}
:before,
:after {
    white-space: pre-line;
}
center {
    text-align: center;
}
abbr,
acronym {
    font-variant: small-caps;
    letter-spacing: 0.1em;
}
:link,
:visited {
    text-decoration: underline;
}
:focus {
    outline: thin dotted invert;
}
/* Begin bidirectionality settings (do not change) */
BDO[DIR='ltr'] {
    direction: ltr;
    unicode-bidi: bidi-override;
}
BDO[DIR='rtl'] {
    direction: rtl;
    unicode-bidi: bidi-override;
}
*[DIR='ltr'] {
    direction: ltr;
    unicode-bidi: embed;
}
*[DIR='rtl'] {
    direction: rtl;
    unicode-bidi: embed;
}
@media print {
    h1 {
        page-break-before: always;
    }
    h1,
    h2,
    h3,
    h4,
    h5,
    h6 {
        page-break-after: avoid;
    }
    ul,
    ol,
    dl {
        page-break-before: avoid;
    }
}
```

当然像上面这样做法确实很方便，既可以节省时间，又能兼顾所有的浏览器。但是好像还有一些标签没统一样式，比如….

[请转下一页：ul和ol的默认样式](ul和ol的默认样式.md)

作者：阿均 写于 2008-4-2 12：30
