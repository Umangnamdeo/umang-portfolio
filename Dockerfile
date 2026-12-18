# syntax=docker/dockerfile:1

# ---- build stage -----------------------------------------------------------
FROM rust:1-slim-bookworm AS builder
WORKDIR /app

# 1) Build dependencies only (cached until Cargo.toml / Cargo.lock change).
COPY Cargo.toml Cargo.lock ./
RUN mkdir src && echo 'fn main() {}' > src/main.rs \
    && cargo build --release --locked \
    && rm -rf src target/release/umang-portfolio target/release/deps/umang_portfolio*

# 2) Build the real binary.
COPY src ./src
COPY assets ./assets
# Make sure cargo sees the real sources as newer than the stub build above.
RUN touch src/main.rs && cargo build --release --locked

# ---- runtime stage ---------------------------------------------------------
FROM debian:bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --no-create-home --uid 10001 app

WORKDIR /app
COPY --from=builder /app/target/release/umang-portfolio /app/umang-portfolio
COPY --from=builder /app/assets /app/assets

ENV PORT=8080
EXPOSE 8080
USER app

# Platforms (Railway, Fly.io) probe GET /health. Docker sends SIGTERM on stop,
# which the server handles for a graceful shutdown.
CMD ["/app/umang-portfolio"]
