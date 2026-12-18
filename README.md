# umang-portfolio

Axum server for the portfolio. The page (HTML, CSS, JS, 404) is compiled into the
binary; extra files such as the CV PDF are served from `public/` at runtime.

```
cargo run --release          # http://localhost:3000
cargo test
```

Put `Umang-Namdeo-CV.pdf` in `public/` (the page links to `/Umang-Namdeo-CV.pdf`).

| Variable     | Default                                         |
| ------------ | ----------------------------------------------- |
| `HOST`       | `0.0.0.0`                                       |
| `PORT`       | `3000`                                          |
| `PUBLIC_DIR` | `public`                                        |
| `SITE_URL`   | `https://umang-portfolio-seven-flax.vercel.app` |
| `RUST_LOG`   | `umang_portfolio=info,tower_http=info`          |

Routes: `/`, `/assets/*`, `/healthz`, `/robots.txt`, `/sitemap.xml`, then `public/`, then a 404 page.

Editing the page: change files in `assets/` and rebuild (they are embedded with `include_str!`).

Note: `Cargo.lock` pins a few crates to versions that build on Rust 1.75. On a recent
toolchain you can run `cargo update` to take the latest.
