# Changelog

This project uses [semantic versioning](https://semver.org).

## 1.1.0 - 2026-12-14

### Added

- Web page for quotes, trades and liquidity.
- Security headers.
- License file and screenshot.

### Changed

- CI uses current GitHub Actions versions.

## 1.0.0 - 2026-12-14

First tagged release.

### Added

- `/quote`, `/add-liquidity`, `/pool` and `/health` routes.
- Input validation and JSON error responses.
- Tests, CI and a Dockerfile.

### Changed

- Amounts have at most 6 decimal places, and rounding favors the pool.
- Trade responses also include `usdcAmount`.

### Fixed

- `/buy-asset` and `/sell-asset` failed because the server did not parse JSON bodies.
- Patched vulnerable dependencies.
