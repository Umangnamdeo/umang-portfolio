//! Axum server for Umang Namdeo's portfolio.
//!
//! The page itself (HTML, CSS, JS, 404) is compiled into the binary, so a
//! release build is a single file. Anything else (e.g. the CV PDF) is served
//! from the `public/` directory at runtime.
//!
//! Environment variables:
//!   HOST        bind address            (default 0.0.0.0)
//!   PORT        bind port               (default 3000)
//!   PUBLIC_DIR  extra static files      (default ./public)
//!   SITE_URL    canonical origin        (default https://umang-portfolio-seven-flax.vercel.app)
//!   RUST_LOG    log filter              (default umang_portfolio=info,tower_http=info)

use std::{
    collections::HashMap,
    env,
    net::{IpAddr, SocketAddr},
    path::PathBuf,
    sync::Arc,
};

use axum::{
    extract::{Path, State},
    http::{header, HeaderMap, HeaderName, HeaderValue, StatusCode},
    response::{IntoResponse, Response},
    routing::get,
    Router,
};
use tower_http::{
    compression::CompressionLayer, services::ServeDir, set_header::SetResponseHeaderLayer,
    trace::TraceLayer,
};
use tracing_subscriber::EnvFilter;

const DEFAULT_SITE_URL: &str = "https://umang-portfolio-seven-flax.vercel.app";

/// Applied to HTML responses only. The page needs: its own scripts, Google
/// Fonts, inline style attributes, a data: favicon, and iframes of the four
/// GitHub Pages demos.
const CSP: &str = "default-src 'self'; \
    script-src 'self'; \
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; \
    font-src https://fonts.gstatic.com; \
    img-src 'self' data:; \
    connect-src 'self'; \
    frame-src https://umangnamdeo.github.io; \
    object-src 'none'; \
    base-uri 'none'; \
    form-action 'none'; \
    frame-ancestors 'none'";

// ---------------------------------------------------------------------------
// Embedded assets
// ---------------------------------------------------------------------------

struct Asset {
    body: &'static str,
    mime: &'static str,
    html: bool,
    etag: HeaderValue,
}

impl Asset {
    fn new(body: &'static str, mime: &'static str, html: bool) -> Self {
        // Weak validator: the body may be compressed on the way out.
        let etag = HeaderValue::from_str(&format!("W/\"{:016x}\"", fnv1a(body.as_bytes())))
            .expect("etag is ASCII");
        Self { body, mime, html, etag }
    }

    /// 200 with the body, or 304 if the client's copy is current.
    fn respond(&self, req_headers: &HeaderMap) -> Response {
        let mut h = HeaderMap::new();
        h.insert(header::ETAG, self.etag.clone());
        // Assets aren't fingerprinted, so always revalidate (cheap 304s).
        h.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-cache"));

        if etag_matches(req_headers, &self.etag) {
            return (StatusCode::NOT_MODIFIED, h).into_response();
        }

        h.insert(header::CONTENT_TYPE, HeaderValue::from_static(self.mime));
        if self.html {
            h.insert(header::CONTENT_SECURITY_POLICY, HeaderValue::from_static(CSP));
        }
        (StatusCode::OK, h, self.body).into_response()
    }
}

fn fnv1a(bytes: &[u8]) -> u64 {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for b in bytes {
        h ^= u64::from(*b);
        h = h.wrapping_mul(0x0000_0100_0000_01b3);
    }
    h
}

fn etag_matches(req: &HeaderMap, etag: &HeaderValue) -> bool {
    let Some(inm) = req.get(header::IF_NONE_MATCH).and_then(|v| v.to_str().ok()) else {
        return false;
    };
    let ours = etag.to_str().unwrap_or_default().trim_start_matches("W/");
    inm.split(',')
        .map(str::trim)
        .any(|c| c == "*" || c.trim_start_matches("W/") == ours)
}

// ---------------------------------------------------------------------------
// App state and handlers
// ---------------------------------------------------------------------------

struct AppState {
    index: Asset,
    assets: HashMap<&'static str, Asset>,
    site_url: String,
}

impl AppState {
    fn new(site_url: &str) -> Self {
        let mut assets = HashMap::new();
        assets.insert(
            "app.css",
            Asset::new(include_str!("../assets/app.css"), "text/css; charset=utf-8", false),
        );
        assets.insert(
            "app.js",
            Asset::new(
                include_str!("../assets/app.js"),
                "text/javascript; charset=utf-8",
                false,
            ),
        );
        assets.insert(
            "theme.js",
            Asset::new(
                include_str!("../assets/theme.js"),
                "text/javascript; charset=utf-8",
                false,
            ),
        );
        Self {
            index: Asset::new(
                include_str!("../assets/index.html"),
                "text/html; charset=utf-8",
                true,
            ),
            assets,
            site_url: site_url.trim_end_matches('/').to_owned(),
        }
    }
}

type Shared = Arc<AppState>;

async fn index(State(s): State<Shared>, headers: HeaderMap) -> Response {
    s.index.respond(&headers)
}

async fn asset(State(s): State<Shared>, Path(name): Path<String>, headers: HeaderMap) -> Response {
    match s.assets.get(name.as_str()) {
        Some(a) => a.respond(&headers),
        None => not_found().await,
    }
}

async fn not_found() -> Response {
    let mut h = HeaderMap::new();
    h.insert(header::CONTENT_TYPE, HeaderValue::from_static("text/html; charset=utf-8"));
    h.insert(header::CONTENT_SECURITY_POLICY, HeaderValue::from_static(CSP));
    h.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    (StatusCode::NOT_FOUND, h, include_str!("../assets/404.html")).into_response()
}

async fn healthz() -> &'static str {
    "ok"
}

async fn robots(State(s): State<Shared>) -> impl IntoResponse {
    (
        [(header::CONTENT_TYPE, "text/plain; charset=utf-8")],
        format!("User-agent: *\nAllow: /\n\nSitemap: {}/sitemap.xml\n", s.site_url),
    )
}

async fn sitemap(State(s): State<Shared>) -> impl IntoResponse {
    (
        [(header::CONTENT_TYPE, "application/xml; charset=utf-8")],
        format!(
            "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n\
             <urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n  \
             <url><loc>{}/</loc></url>\n</urlset>\n",
            s.site_url
        ),
    )
}

fn app(state: Shared, public_dir: PathBuf) -> Router {
    let sec = |name: &'static str, value: &'static str| {
        SetResponseHeaderLayer::if_not_present(
            HeaderName::from_static(name),
            HeaderValue::from_static(value),
        )
    };

    Router::new()
        .route("/", get(index))
        .route("/assets/*file", get(asset))
        .route("/healthz", get(healthz))
        .route("/robots.txt", get(robots))
        .route("/sitemap.xml", get(sitemap))
        // Anything else: try `public/`, otherwise the styled 404 page.
        .fallback_service(ServeDir::new(public_dir).fallback(get(not_found)))
        .with_state(state)
        .layer(sec("x-content-type-options", "nosniff"))
        .layer(sec("x-frame-options", "DENY"))
        .layer(sec("referrer-policy", "strict-origin-when-cross-origin"))
        .layer(sec("permissions-policy", "camera=(), geolocation=(), payment=()"))
        .layer(CompressionLayer::new())
        .layer(TraceLayer::new_for_http())
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| EnvFilter::new("umang_portfolio=info,tower_http=info")),
        )
        .init();

    let host: IpAddr = env::var("HOST")
        .unwrap_or_else(|_| "0.0.0.0".into())
        .parse()
        .expect("HOST must be an IP address");
    let port: u16 = env::var("PORT")
        .ok()
        .map(|p| p.parse().expect("PORT must be a number between 0 and 65535"))
        .unwrap_or(3000);
    let public_dir = PathBuf::from(env::var("PUBLIC_DIR").unwrap_or_else(|_| "public".into()));
    let site_url = env::var("SITE_URL").unwrap_or_else(|_| DEFAULT_SITE_URL.into());

    let router = app(Arc::new(AppState::new(&site_url)), public_dir);

    let addr = SocketAddr::new(host, port);
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .unwrap_or_else(|e| panic!("could not bind {addr}: {e}"));
    tracing::info!("listening on http://{addr}");

    axum::serve(listener, router)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .expect("server error");
    tracing::info!("shut down cleanly");
}

async fn shutdown_signal() {
    let ctrl_c = async {
        tokio::signal::ctrl_c().await.expect("failed to install Ctrl-C handler");
    };

    #[cfg(unix)]
    let terminate = async {
        tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
            .expect("failed to install SIGTERM handler")
            .recv()
            .await;
    };
    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{body::Body, http::Request};
    use http_body_util::BodyExt;
    use tower::ServiceExt;

    fn router() -> Router {
        // Point at a directory that doesn't exist: only embedded routes + 404.
        app(Arc::new(AppState::new("https://example.test/")), PathBuf::from("does-not-exist"))
    }

    async fn get_req(uri: &str, headers: &[(&str, &str)]) -> Response {
        let mut b = Request::builder().uri(uri);
        for (k, v) in headers {
            b = b.header(*k, *v);
        }
        router().oneshot(b.body(Body::empty()).unwrap()).await.unwrap()
    }

    async fn text(res: Response) -> String {
        String::from_utf8(res.into_body().collect().await.unwrap().to_bytes().to_vec()).unwrap()
    }

    #[tokio::test]
    async fn index_is_html_with_security_headers() {
        let res = get_req("/", &[]).await;
        assert_eq!(res.status(), StatusCode::OK);
        assert_eq!(res.headers()[header::CONTENT_TYPE], "text/html; charset=utf-8");
        assert!(res.headers().contains_key(header::CONTENT_SECURITY_POLICY));
        assert_eq!(res.headers()["x-content-type-options"], "nosniff");
        assert!(text(res).await.contains("Umang Namdeo"));
    }

    #[tokio::test]
    async fn every_asset_referenced_by_index_is_served() {
        let html = text(get_req("/", &[]).await).await;
        let mut found = 0;
        for part in html.split("/assets/").skip(1) {
            let name: String = part.chars().take_while(|c| c.is_ascii_alphanumeric() || *c == '.').collect();
            let res = get_req(&format!("/assets/{name}"), &[]).await;
            assert_eq!(res.status(), StatusCode::OK, "missing asset {name}");
            found += 1;
        }
        assert!(found >= 3, "expected app.css, app.js and theme.js, found {found}");
    }

    #[tokio::test]
    async fn assets_have_correct_types() {
        assert_eq!(get_req("/assets/app.css", &[]).await.headers()[header::CONTENT_TYPE], "text/css; charset=utf-8");
        assert_eq!(get_req("/assets/app.js", &[]).await.headers()[header::CONTENT_TYPE], "text/javascript; charset=utf-8");
    }

    #[tokio::test]
    async fn conditional_get_returns_304() {
        let first = get_req("/assets/app.css", &[]).await;
        let etag = first.headers()[header::ETAG].to_str().unwrap().to_owned();
        let second = get_req("/assets/app.css", &[("if-none-match", &etag)]).await;
        assert_eq!(second.status(), StatusCode::NOT_MODIFIED);
        let stale = get_req("/assets/app.css", &[("if-none-match", "W/\"0000000000000000\"")]).await;
        assert_eq!(stale.status(), StatusCode::OK);
    }

    #[tokio::test]
    async fn gzip_when_requested() {
        let res = get_req("/", &[("accept-encoding", "gzip")]).await;
        assert_eq!(res.headers()[header::CONTENT_ENCODING], "gzip");
    }

    #[tokio::test]
    async fn unknown_paths_give_styled_404() {
        for uri in ["/nope", "/assets/nope.js"] {
            let res = get_req(uri, &[]).await;
            assert_eq!(res.status(), StatusCode::NOT_FOUND, "{uri}");
            assert!(text(res).await.contains("<h1>404</h1>"));
        }
    }

    #[tokio::test]
    async fn path_traversal_is_rejected() {
        for uri in ["/..%2fCargo.toml", "/%2e%2e/Cargo.toml", "/assets/..%2f..%2fCargo.toml"] {
            let res = get_req(uri, &[]).await;
            assert_eq!(res.status(), StatusCode::NOT_FOUND, "{uri}");
        }
    }

    #[tokio::test]
    async fn utility_routes() {
        assert_eq!(text(get_req("/healthz", &[]).await).await, "ok");
        let robots = text(get_req("/robots.txt", &[]).await).await;
        assert!(robots.contains("Sitemap: https://example.test/sitemap.xml"));
        let sitemap = text(get_req("/sitemap.xml", &[]).await).await;
        assert!(sitemap.contains("<loc>https://example.test/</loc>"));
    }
}
