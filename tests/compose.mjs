import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

const random = () => randomBytes(32).toString("hex");
const erd = readFileSync("docs/architecture/phase-1-erd.mmd", "utf8");
const entities = [...erd.matchAll(/^  (\w+) \{([^}]+)\}/gm)];
const columns = entities.flatMap(([, table, body]) =>
  body
    .trim()
    .split("\n")
    .map((row) => table + "|" + row.trim().split(/\s+/)[1]),
);
assert.ok(columns.length > 0);

for (const suite of ["api", "browser"]) {
  const project = "uolp_check_" + randomBytes(12).toString("hex");
  const env = {
    ...process.env,
    PORT: "3189",
    ADMIN_LOGIN: "testadmin",
    ADMIN_PASSWORD: random(),
    JWT_SECRET: random(),
    POSTGRES_PASSWORD: random(),
    APP_DB_PASSWORD: random(),
    BACKUP_PATH: "backups",
    COOKIE_SECURE: "false",
  };
  const compose = (...args) =>
    execFileSync(
      "docker",
      [
        "compose",
        "-p",
        project,
        "-f",
        "compose.yaml",
        "-f",
        "tests/compose.test.yaml",
        ...args,
      ],
      { env, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
    ).trim();
  const up = () =>
    compose("up", "--no-build", "--wait", "--wait-timeout", "120");
  const query = (sql, db = "uolp") =>
    compose(
      "exec",
      "-T",
      "db",
      "psql",
      "-X",
      "-v",
      "ON_ERROR_STOP=1",
      "-U",
      "uolp",
      "-d",
      db,
      "-Atc",
      sql,
    );
  // Compare all rows, including binary attachments, without printing their contents.
  const snapshot = (db) =>
    query(
      entities
        .map(
          ([, table]) =>
            `SELECT '${table}', count(*), encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(t) ORDER BY id)::text,'[]'),'UTF8')),'hex') FROM "${table}" t`,
        )
        .join(" UNION ALL ") + " ORDER BY 1",
      db,
    );
  try {
    up();
    const port = compose("port", "db", "5432").match(
      /^127\.0\.0\.1:(\d+)$/,
    )?.[1];
    assert.ok(port);
    assert.equal(query('SELECT login FROM "User"'), "testadmin");
    assert.equal(query('SELECT count(*) FROM "Stock"'), "0");
    assert.deepEqual(
      query(
        "SELECT table_name,column_name FROM information_schema.columns WHERE table_schema='public' AND table_name <> '_prisma_migrations'",
      )
        .split("\n")
        .sort(),
      columns.sort(),
    );
    console.log(
      "ERD verified:",
      entities.length,
      "tables,",
      columns.length,
      "columns",
    );
    env.DATABASE_URL = `postgresql://uolp:${env.POSTGRES_PASSWORD}@127.0.0.1:${port}/uolp?schema=public`;
    env.TEST_SCHEMA = "public";
    const options = { env, stdio: "inherit" };
    if (suite === "browser") execFileSync("playwright", ["test"], options);
    else {
      execFileSync(
        process.execPath,
        [
          "--import",
          "tsx",
          "--test",
          "--test-isolation=none",
          "tests/integration.ts",
        ],
        options,
      );
      const before = snapshot();
      assert.match(before, /Movement\|[1-9]/);
      assert.match(before, /Photo\|[1-9]/);
      compose("down");
      up();
      assert.equal(snapshot(), before);
      compose(
        "exec",
        "-T",
        "backup",
        "sh",
        "-ec",
        `
        for attempt in $(seq 1 30); do
          set -- /backups/uolp-*.dump
          if [ "$#" -ge 2 ]; then break; fi
          sleep 1
        done
        test "$#" -ge 2
        for latest do :; done
        pg_restore -l "$latest" >/dev/null
        createdb uolp_restore
        pg_restore --no-acl --no-owner --exit-on-error -d uolp_restore "$latest"
      `,
      );
      assert.equal(snapshot("uolp_restore"), before);
      console.log("Restart and pg_restore verified for all application tables");
    }
  } finally {
    // Only the randomly named project above owns these two temporary volumes.
    compose("down", "--volumes");
  }
}
