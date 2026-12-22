export function assertSafeTestDatabase(scriptName: string) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      `[${scriptName}] Refusing to run destructive test/verification script when NODE_ENV=production.`
    )
  }

  if (process.env.ALLOW_DESTRUCTIVE_TEST_DB !== 'true') {
    throw new Error(
      `[${scriptName}] Blocked by safety guard. Set ALLOW_DESTRUCTIVE_TEST_DB=true against a non-production database to run.`
    )
  }

  const dbUrl = process.env.DATABASE_URL || ''
  if (
    dbUrl &&
    !/localhost|127\.0\.0\.1|staging|test|dev/i.test(dbUrl) &&
    process.env.CONFIRM_NON_LOCAL_TEST_DB !== 'true'
  ) {
    throw new Error(
      `[${scriptName}] Refusing to run against non-local DATABASE_URL without CONFIRM_NON_LOCAL_TEST_DB=true.`
    )
  }
}
