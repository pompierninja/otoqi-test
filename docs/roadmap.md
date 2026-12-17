# Roadmap

Built in eighteen blocks. Block 0 is the first commit, pushed to `main`; every later block is one
pull request, checked by CI and the main session before it is merged, the risky ones reviewed on
GitHub.

| | Block | | Pull request |
|:---:|:---:|---|:---:|
| ✅ | 0 | Repository | [`f6b6623`](https://github.com/pompierninja/otoqi-test/commit/f6b6623) |
| ✅ | 1 | API skeleton: validated config, uniform errors, CI | [#3](https://github.com/pompierninja/otoqi-test/pull/3) |
| ✅ | 2 | Database: Prisma schema, migrations, Testcontainers | [#6](https://github.com/pompierninja/otoqi-test/pull/6) |
| ✅ | 3 | Seed: the demo accounts and the 230 transports | [#10](https://github.com/pompierninja/otoqi-test/pull/10) |
| ✅ | 4 | Authorization: permission matrix, deny by default | [#12](https://github.com/pompierninja/otoqi-test/pull/12) |
| ✅ | 5 | Authentication: login, sessions, refresh, logout | [#15](https://github.com/pompierninja/otoqi-test/pull/15) |
| ✅ | 5b | API reference: OpenAPI document and Swagger UI | [#16](https://github.com/pompierninja/otoqi-test/pull/16) |
| ✅ | 6 | Transports API: list, filters, status update | [#17](https://github.com/pompierninja/otoqi-test/pull/17) |
| ✅ | 6b | Pagination: keyset cursor, server-side sort, total and next link | [#25](https://github.com/pompierninja/otoqi-test/pull/25) |
| ✅ | 7 | Web skeleton: OTOQI's look, controls, HTTP client | [#18](https://github.com/pompierninja/otoqi-test/pull/18) |
| ✅ | 8 | Web auth: session, refresh, sign-in | [#19](https://github.com/pompierninja/otoqi-test/pull/19) |
| ✅ | 9 | Web transports: list, filters, sort, pages, status update | [#24](https://github.com/pompierninja/otoqi-test/pull/24) |
| ✅ | 9b | Polish: feedback states, searchable filters, motion, responsive, accessibility | [#27](https://github.com/pompierninja/otoqi-test/pull/27) |
| ✅ | 10 | Full stack with Docker Compose, browser tests | [#32](https://github.com/pompierninja/otoqi-test/pull/32) |
| ✅ | 11 | Infrastructure: Terraform for Cloud Run, Cloud SQL and secrets | [#21](https://github.com/pompierninja/otoqi-test/pull/21) |
| ✅ | 12 | Delivery: deploy on every push to `main`, Netlify, first release | [#23](https://github.com/pompierninja/otoqi-test/pull/23) |
| ✅ | 13 | Routes: a home dashboard, shareable list addresses | [#38](https://github.com/pompierninja/otoqi-test/pull/38) |
| ✅ | 14 | Search: by ID, plate, place or driver, as you type | [#50](https://github.com/pompierninja/otoqi-test/pull/50) |

Beside the blocks, the fixes of a review of the whole repository and one last feature, each in its
own pull request:

- [#29](https://github.com/pompierninja/otoqi-test/pull/29) **Infrastructure:** the federation
  admits only `ci.yml` run by a push to `main`, and the release job runs as its own account, out of
  the JWT secret's reach.
- [#30](https://github.com/pompierninja/otoqi-test/pull/30) **API:** the login throttle keyed on
  address and account, the standard `Retry-After`, the role read live with the session, keyset
  paging moved to `common/pagination`, the seed in `src/seed/` and checking its CSV, lint failing
  on warnings.
- [#31](https://github.com/pompierninja/otoqi-test/pull/31) **Web:** focus kept on a control while
  it waits, a page's range counted from its rows, paging moved to `shared/pagination`, flags in the
  table, grey initials avatars.
- [#28](https://github.com/pompierninja/otoqi-test/pull/28) **Docs:** every claim matched to the
  record.
- [#33](https://github.com/pompierninja/otoqi-test/pull/33) **Copy buttons** on the transport ID
  and the plate.

Every decision, with the alternative it beat and its cost, is in the
[design's §13](superpowers/specs/2026-12-14-mini-otoqi-design.md#13-decisions-explained), and
what was left out on purpose in [§15](superpowers/specs/2026-12-14-mini-otoqi-design.md#15-out-of-scope).
