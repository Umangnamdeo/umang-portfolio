//! Axum server for Umang Namdeo's portfolio.
//!
//! Static files are served from the `assets/` directory at runtime
//! (`/` -> `assets/index.html`, `/assets/*` -> `assets/*`).
//!
//! Environment variables:
//!   PORT        listen port              (default 8080)
//!   HOST        bind address             (default 0.0.0.0)
//!   ASSETS_DIR  static files directory   (default ./assets)
//!   SITE_URL    canonical origin         (default https://umang-portfolio-seven-flax.vercel.app)
//!   RUST_LOG    log filter               (default umang_portfolio=info,tower_http=info)

use std::{
    env,
    net::{IpAddr, SocketAddr},
    path::PathBuf,
    sync::Arc,
};

use axum::{
    extract::State,
    http::{header, HeaderName, HeaderValue, StatusCode},
    middleware::map_response,
    response::{IntoResponse, Response},
    routing::{get, MethodRouter},
    Router,
};
use tower_http::{
    compression::CompressionLayer, services::ServeDir, set_header::SetResponseHeaderLayer,
    trace::TraceLayer,
};
use tracing_subscriber::EnvFilter;

const DEFAULT_SITE_URL: &str = "https://umang-portfolio-seven-flax.vercel.app";
const DEFAULT_PORT: u16 = 8080;

/// Used only if `assets/404.html` is missing.
const FALLBACK_404: &str = "<!doctype html><meta charset=\"utf-8\"><title>404</title>\
    <h1>404</h1><p>Not found. <a href=\"/\">Back to the portfolio</a></p>";

/// Added to HTML responses. The page needs: its own scripts, Google Fonts,
/// inline style attributes, a data: favicon, and iframes of the four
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

struct AppState {
    site_url: String,
}

type Shared = Arc<AppState>;

// ---------------------------------------------------------------------------
// Handlers
// ---------------------------------------------------------------------------

async fn health() -> &'static str {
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

/// The page is a single document, not a client-side router, so unknown paths
/// get a real 404 (rather than silently returning index.html with a 200).
fn not_found_handler(page: Arc<str>) -> MethodRouter {
    get(move || {
        let page = page.clone();
        async move {
            (
                StatusCode::NOT_FOUND,
                [
                    (header::CONTENT_TYPE, "text/html; charset=utf-8"),
                    (header::CACHE_CONTROL, "no-store"),
                ],
                page.to_string(),
            )
                .into_response()
        }
    })
}

/// Adds the CSP to HTML responses and a charset to text responses that lack one.
async fn finish_response(mut res: Response) -> Response {
    let ct = res
        .headers()
        .get(header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .map(str::to_owned);

    if let Some(ct) = ct {
        let is_text = ct.starts_with("text/")
            || ct.starts_with("application/javascript")
            || ct.starts_with("application/xml");
        if is_text && !ct.contains("charset") {
            if let Ok(v) = HeaderValue::from_str(&format!("{ct}; charset=utf-8")) {
                res.headers_mut().insert(header::CONTENT_TYPE, v);
            }
        }
        if ct.starts_with("text/html") {
            res.headers_mut()
                .insert(header::CONTENT_SECURITY_POLICY, HeaderValue::from_static(CSP));
        }
    }
    res
}

fn app(state: Shared, assets_dir: PathBuf, not_found_page: Arc<str>) -> Router {
    let nf = not_found_handler(not_found_page);
    let hdr = |name: &'static str, value: &'static str| {
        SetResponseHeaderLayer::if_not_present(
            HeaderName::from_static(name),
            HeaderValue::from_static(value),
        )
    };

    Router::new()
        .route("/health", get(health))
        .route("/robots.txt", get(robots))
        .route("/sitemap.xml", get(sitemap))
        // /assets/<file>  ->  assets/<file>
        .nest_service("/assets", ServeDir::new(&assets_dir).fallback(nf.clone()))
        // /  ->  assets/index.html, and root-level files such as the CV PDF.
        .fallback_service(ServeDir::new(&assets_dir).fallback(nf))
        .with_state(state)
        .layer(map_response(finish_response))
        // Files aren't fingerprinted: always revalidate (ServeDir sends Last-Modified).
        .layer(hdr("cache-control", "no-cache"))
        .layer(hdr("x-content-type-options", "nosniff"))
        .layer(hdr("x-frame-options", "DENY"))
        .layer(hdr("referrer-policy", "strict-origin-when-cross-origin"))
        .layer(hdr("permissions-policy", "camera=(), geolocation=(), payment=()"))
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
    let port: u16 = match env::var("PORT") {
        Ok(p) => p.parse().expect("PORT must be a number between 0 and 65535"),
        Err(_) => DEFAULT_PORT,
    };
    let assets_dir = PathBuf::from(env::var("ASSETS_DIR").unwrap_or_else(|_| "assets".into()));
    let site_url = env::var("SITE_URL").unwrap_or_else(|_| DEFAULT_SITE_URL.into());

    // Fail at startup, not with a 404 at request time, if the files are missing.
    let index = assets_dir.join("index.html");
    assert!(
        index.is_file(),
        "{} not found. Run from the repo root or set ASSETS_DIR.",
        index.display()
    );
    let not_found_page: Arc<str> = std::fs::read_to_string(assets_dir.join("404.html"))
        .unwrap_or_else(|_| FALLBACK_404.to_owned())
        .into();

    let state = Arc::new(AppState { site_url: site_url.trim_end_matches('/').to_owned() });
    let router = app(state, assets_dir.clone(), not_found_page);

    let addr = SocketAddr::new(host, port);
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .unwrap_or_else(|e| panic!("could not bind {addr}: {e}"));
    tracing::info!("serving {} on http://{addr}", assets_dir.display());

    axum::serve(listener, router)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .expect("server error");
    tracing::info!("shut down cleanly");
}

/// Resolves on Ctrl+C, or on SIGTERM (what Docker, Railway and Fly send) on Unix.
async fn shutdown_signal() {
    let ctrl_c = async {
        tokio::signal::ctrl_c().await.expect("failed to install Ctrl+C handler");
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
        _ = ctrl_c => tracing::info!("received Ctrl+C, shutting down"),
        _ = terminate => tracing::info!("received SIGTERM, shutting down"),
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
        let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("assets");
        let page = std::fs::read_to_string(dir.join("404.html")).unwrap();
        app(Arc::new(AppState { site_url: "https://example.test".into() }), dir, page.into())
    }

    async fn send(method: &str, uri: &str, headers: &[(&str, &str)]) -> Response {
        let mut b = Request::builder().method(method).uri(uri);
        for (k, v) in headers {
            b = b.header(*k, *v);
        }
        router().oneshot(b.body(Body::empty()).unwrap()).await.unwrap()
    }

    async fn get_req(uri: &str) -> Response {
        send("GET", uri, &[]).await
    }

    async fn text(res: Response) -> String {
        String::from_utf8(res.into_body().collect().await.unwrap().to_bytes().to_vec()).unwrap()
    }

    #[tokio::test]
    async fn root_serves_index_with_security_headers() {
        let res = get_req("/").await;
        assert_eq!(res.status(), StatusCode::OK);
        assert_eq!(res.headers()[header::CONTENT_TYPE], "text/html; charset=utf-8");
        assert!(res.headers().contains_key(header::CONTENT_SECURITY_POLICY));
        assert_eq!(res.headers()["x-content-type-options"], "nosniff");
        assert!(text(res).await.contains("Umang Namdeo"));
    }

    #[tokio::test]
    async fn every_asset_referenced_by_index_is_served() {
        let html = text(get_req("/").await).await;
        let mut found = 0;
        for part in html.split("/assets/").skip(1) {
            let name: String =
                part.chars().take_while(|c| c.is_ascii_alphanumeric() || *c == '.').collect();
            let res = get_req(&format!("/assets/{name}")).await;
            assert_eq!(res.status(), StatusCode::OK, "missing asset {name}");
            found += 1;
        }
        assert!(found >= 3, "expected app.css, app.js and theme.js, found {found}");
    }

    #[tokio::test]
    async fn assets_have_correct_types_and_charset() {
        let css = get_req("/assets/app.css").await;
        assert_eq!(css.headers()[header::CONTENT_TYPE], "text/css; charset=utf-8");
        let js = get_req("/assets/app.js").await;
        let ct = js.headers()[header::CONTENT_TYPE].to_str().unwrap().to_owned();
        assert!(ct.contains("javascript") && ct.contains("charset=utf-8"), "{ct}");
    }

    #[tokio::test]
    async fn conditional_get_returns_304() {
        let first = get_req("/assets/app.css").await;
        let lm = first.headers()[header::LAST_MODIFIED].to_str().unwrap().to_owned();
        let second = send("GET", "/assets/app.css", &[("if-modified-since", &lm)]).await;
        assert_eq!(second.status(), StatusCode::NOT_MODIFIED);
    }

    #[tokio::test]
    async fn gzip_when_requested() {
        let res = send("GET", "/", &[("accept-encoding", "gzip")]).await;
        assert_eq!(res.headers()[header::CONTENT_ENCODING], "gzip");
    }

    #[tokio::test]
    async fn unknown_paths_give_styled_404() {
        for uri in ["/nope", "/assets/nope.js"] {
            let res = get_req(uri).await;
            assert_eq!(res.status(), StatusCode::NOT_FOUND, "{uri}");
            assert!(text(res).await.contains("<h1>404</h1>"), "{uri}");
        }
    }

    #[tokio::test]
    async fn path_traversal_is_rejected() {
        for uri in ["/..%2fCargo.toml", "/%2e%2e/Cargo.toml", "/assets/..%2f..%2fCargo.toml"] {
            let body = text(get_req(uri).await).await;
            assert!(!body.contains("[package]"), "{uri} leaked Cargo.toml");
        }
    }

    #[tokio::test]
    async fn health_route() {
        let res = get_req("/health").await;
        assert_eq!(res.status(), StatusCode::OK);
        assert_eq!(text(res).await, "ok");
        assert_eq!(send("HEAD", "/health", &[]).await.status(), StatusCode::OK);
    }

    #[tokio::test]
    async fn robots_and_sitemap_use_site_url() {
        assert!(text(get_req("/robots.txt").await)
            .await
            .contains("Sitemap: https://example.test/sitemap.xml"));
        assert!(text(get_req("/sitemap.xml").await)
            .await
            .contains("<loc>https://example.test/</loc>"));
    }
}
