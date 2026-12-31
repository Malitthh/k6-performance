# Contributing

1. Fork this repository and clone your fork.
2. Follow the Quick start in the [README](README.md) and make sure `npm test` is green.
3. Create a branch: `git checkout -b test/what-you-add`
4. Make your change. Say which risk of [docs/TEST-STRATEGY.md](docs/TEST-STRATEGY.md) it covers. The rules are in
   [docs/CODE-GUIDE.md](docs/CODE-GUIDE.md).
5. Run `npm run format` and `npm run quality-gate`.
6. Commit, push to your fork and open a pull request to `main`.

Do not raise the limits in `src/config/settings.ts` and do not add a host that is not yours.

## Commit messages

`type: what changed`, for example `test: add a customer who only looks`.
Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `revert`.

Questions? [Open an issue](https://github.com/Malitthh/k6-performance/issues).
