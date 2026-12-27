# Portfolio

The portfolio and blog of Manoj Kumar Maharana, live at [mkmah.vercel.app](https://mkmah.vercel.app).

The home page is one scroll story. A single object made of fur turns into each chapter as you scroll.

It is built with Astro, three.js and Tailwind CSS.

## Run it

You need [Bun](https://bun.sh) and Node 22.23.4 or newer.

```bash
bun install
bun dev
```

| Command | What it does |
| :--- | :--- |
| `bun dev` | Starts the site on your computer. |
| `bun run build` | Checks the types, builds the site and makes the search index. |
| `bun preview` | Shows the built site. |
| `bun format` | Checks the formatting. `bun format:write` fixes it. |

Comments under posts need a GitHub OAuth app. Copy `.env.example` to `.env` and fill it in.

## Where things are

| Folder | What is in it |
| :--- | :--- |
| `src/fur` | The fur: shapes, strands, shaders and the ID card. |
| `src/data` | The words on the home page. |
| `src/components/home` | Scrolling, dialogs and tilt on the home page. |
| `src/content/posts` | The blog posts. |

## License

[MIT](LICENSE). Parts of the blog come from the [Litos](https://github.com/Dnzzk2/Litos) theme by Dnzzk2.
