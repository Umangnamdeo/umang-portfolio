# umang-portfolio

Rust/Axum server for the portfolio site. Static files are read from `assets/` at runtime:
`/` serves `assets/index.html`, `/assets/*` serves `assets/*`, and unknown paths get `assets/404.html` with a real 404.

```
cargo run --release        # http://localhost:8080
cargo test
docker build -t umang-portfolio . && docker run --rm -p 8080:8080 umang-portfolio
```

| Variable     | Default                                         |
| ------------ | ----------------------------------------------- |
| `PORT`       | `8080`                                          |
| `HOST`       | `0.0.0.0`                                       |
| `ASSETS_DIR` | `assets`                                        |
| `SITE_URL`   | `https://umang-portfolio-seven-flax.vercel.app` |
| `RUST_LOG`   | `umang_portfolio=info,tower_http=info`          |

Routes: `GET /health` (200 `ok`), `/robots.txt`, `/sitemap.xml`, then `assets/`, then 404.
The CV button links to `/Umang-Namdeo-CV.pdf`: put `Umang-Namdeo-CV.pdf` in `assets/`.
The server exits at startup if `assets/index.html` is missing. SIGTERM and Ctrl+C shut it down gracefully.

## Deploying

Vercel cannot run this server, so host it on Railway or Fly.io and use Vercel only to redirect.

**Railway**: New Project > Deploy from GitHub repo. It detects the `Dockerfile` and injects `PORT`.
Under Settings > Networking, generate a domain, and set the health check path to `/health`.

**Fly.io**: `fly launch` (accept the detected Dockerfile; set the internal port to 8080), then `fly deploy`.
In the generated `fly.toml`, add an HTTP check on `/health`.

**Vercel**: after the new host is live, replace `REPLACE-WITH-NEW-HOST.example` in `vercel.json`
(Vercel redirects cannot read env vars, so the target is edited in the file), commit and push.
All paths then 308-redirect to the new host. To stop using Vercel instead, delete the project
(Project > Settings > General) and remove `vercel.json`.

Also update `SITE_URL` and the canonical / `og:url` / JSON-LD URLs in `assets/index.html` to the final address.

`Cargo.lock` pins a few crates so the project builds on older Rust; `cargo update` is fine on a recent toolchain.
