# A tour of markdown

mdgloss renders GitHub-flavoured markdown. This page shows the parts you meet most often, so you can check how highlights look on each of them.

## Text

Plain paragraphs can hold **bold**, _italic_, `inline code` and [links](https://commonmark.org). A highlight can start in plain text and end **inside bold text**.

## Lists

- Unordered lists
- With several items
  - And nested ones

1. Ordered lists
2. Count for you

- [x] Task lists show their state
- [ ] And can't be ticked here

## Code

```ts
function greet(name: string): string {
  return `Hello, ${name}`;
}
```

## Tables

| Feature    | Desktop | Web demo |
| ---------- | ------- | -------- |
| Highlights | Yes     | Yes      |
| Comments   | Yes     | Yes      |
| Your files | Yes     | No       |

## Quotes

> Markdown is intended to be as easy-to-read and easy-to-write as is feasible.

## Footnotes

Footnotes are numbered for you.[^1]

[^1]: Like this one.
