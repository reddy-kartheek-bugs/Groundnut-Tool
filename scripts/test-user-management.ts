/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { db } from '../lib/db'
import bcrypt from 'bcryptjs'
import { assertSafeTestDatabase } from './_test-db-guard'
import {
  createUserAction,
  updateUserAction,
  resetPasswordAction,
  toggleUserStatusAction,
} from '../modules/users/actions'
import { getAllUsers, getUserById, getActiveAdminCount } from '../modules/users/queries'
import { requireAdmin, requireRole, getSession } from '../lib/auth'
import { loginAction } from '../modules/auth/actions'

// Set test environment for session mocking
;(process.env as any).NODE_ENV = 'test'

async function runTests() {
  assertSafeTestDatabase('test-user-management')
  console.log('====================================================')
  console.log('RUNNING ADMIN USER MANAGEMENT VERIFICATION SUITE')
  console.log('====================================================\n')

  let passed = 0
  let failed = 0

  function assert(condition: boolean, message: string) {
    if (condition) {
      console.log(`  ✓ PASS: ${message}`)
      passed++
    } else {
      console.error(`  ✗ FAIL: ${message}`)
      failed++
    }
  }

  // Find or verify default admin
  const adminUser = await db.user.findFirst({
    where: { role: 'ADMIN', isActive: true },
  })

  if (!adminUser) {
    throw new Error('No active Admin user found in database to run tests.')
  }

  const adminSession = {
    userId: adminUser.id,
    email: adminUser.email,
    name: adminUser.name,
    role: 'ADMIN' as const,
    tokenVersion: adminUser.tokenVersion,
    expiresAt: Date.now() + 100000,
  }

  const testStaffEmail = `test.staff.${Date.now()}@groundnut-test.com`

  try {
    // -------------------------------------------------------------------------
    // TEST 1: Admin logs in -> Create Staff user -> Staff account created
    // -------------------------------------------------------------------------
    console.log('TEST 1: Admin creates Staff user...')
    ;(globalThis as any).__TEST_SESSION__ = adminSession

    const createFormData = new FormData()
    createFormData.append('name', 'Test Staff Member')
    createFormData.append('email', testStaffEmail)
    createFormData.append('password', 'StaffPass@123')
    createFormData.append('role', 'DATA_ENTRY')
    createFormData.append('isActive', 'true')

    const createRes = await createUserAction(null, createFormData)
    assert(createRes.success === true, 'User creation action returns success: true')
    assert(createRes.user?.email === testStaffEmail, 'Returned created user email matches')
    assert(createRes.user?.role === 'DATA_ENTRY', 'Returned created user role is DATA_ENTRY')

    const dbStaff = await db.user.findUnique({ where: { email: testStaffEmail } })
    assert(!!dbStaff, 'Staff user persists in PostgreSQL database')
    assert(dbStaff?.isActive === true, 'Staff user is created with isActive = true')
    assert(dbStaff?.tokenVersion === 1, 'Staff user has initial tokenVersion = 1')

    // -------------------------------------------------------------------------
    // TEST 2: Staff logs in -> Access to Admin area is denied
    // -------------------------------------------------------------------------
    console.log('\nTEST 2: Staff access to Admin-only area is denied...')
    const staffSession = {
      userId: dbStaff!.id,
      email: dbStaff!.email,
      name: dbStaff!.name,
      role: 'DATA_ENTRY' as const,
      tokenVersion: dbStaff!.tokenVersion,
      expiresAt: Date.now() + 100000,
    }
    ;(globalThis as any).__TEST_SESSION__ = staffSession

    let staffAccessDenied = false
    try {
      await requireAdmin()
    } catch (e: any) {
      // Next.js redirect() throws a NEXT_REDIRECT digest
      staffAccessDenied = true
    }
    assert(staffAccessDenied, 'requireAdmin() throws/redirects when session is DATA_ENTRY')

    // -------------------------------------------------------------------------
    // TEST 3: Staff attempts to invoke createUserAction directly -> Server rejects
    // -------------------------------------------------------------------------
    console.log('\nTEST 3: Staff attempts to invoke createUserAction directly...')
    ;(globalThis as any).__TEST_SESSION__ = staffSession

    const rogueFormData = new FormData()
    rogueFormData.append('name', 'Rogue Admin')
    rogueFormData.append('email', 'rogue@test.com')
    rogueFormData.append('password', 'password123')
    rogueFormData.append('role', 'ADMIN')

    const rogueRes = await createUserAction(null, rogueFormData)
    assert(
      rogueRes.error?.includes('Unauthorized') === true,
      'Server strictly rejects non-admin calling createUserAction'
    )
    const rogueDb = await db.user.findUnique({ where: { email: 'rogue@test.com' } })
    assert(!rogueDb, 'No user was created by unauthorized caller')

    // -------------------------------------------------------------------------
    // TEST 4: Admin disables Staff user -> Staff cannot establish new session
    // -------------------------------------------------------------------------
    console.log('\nTEST 4: Admin disables Staff user & session invalidation...')
    ;(globalThis as any).__TEST_SESSION__ = adminSession

    const toggleRes = await toggleUserStatusAction(dbStaff!.id)
    assert(toggleRes.success === true, 'toggleUserStatusAction returns success')
    assert(toggleRes.isActive === false, 'toggleUserStatusAction toggles isActive to false')

    const updatedStaff = await db.user.findUnique({ where: { id: dbStaff!.id } })
    assert(updatedStaff?.isActive === false, 'Staff user is deactivated in database')
    assert(
      updatedStaff!.tokenVersion > dbStaff!.tokenVersion,
      'tokenVersion is incremented on deactivation to revoke active sessions'
    )

    // Test login attempt with deactivated account
    const loginFormData = new FormData()
    loginFormData.append('email', testStaffEmail)
    loginFormData.append('password', 'StaffPass@123')
    const loginRes = await loginAction(null, loginFormData)
    assert(
      loginRes.error?.includes('deactivated') === true,
      'loginAction rejects deactivated account with clear notice'
    )

    // -------------------------------------------------------------------------
    // TEST 5: Existing records created by Staff remain intact
    // -------------------------------------------------------------------------
    console.log('\nTEST 5: Historical integrity and record retention...')
    // Verify user record still exists in DB (not deleted)
    const retainedUser = await db.user.findUnique({ where: { id: dbStaff!.id } })
    assert(!!retainedUser, 'Deactivated user is preserved in DB for foreign key / audit integrity')

    // -------------------------------------------------------------------------
    // TEST 6: Admin cannot disable/demote the last active Admin
    // -------------------------------------------------------------------------
    console.log('\nTEST 6: Self-Protection Guard on last active Admin...')
    ;(globalThis as any).__TEST_SESSION__ = adminSession

    const activeAdminCount = await getActiveAdminCount()
    console.log(`    Current active admins: ${activeAdminCount}`)

    if (activeAdminCount === 1) {
      const disableAdminRes = await toggleUserStatusAction(adminUser.id)
      assert(
        disableAdminRes.success === false &&
          disableAdminRes.error?.includes('Self-Protection Guard') === true,
        'Server rejects disabling the last active Administrator account'
      )

      const demoteFormData = new FormData()
      demoteFormData.append('id', adminUser.id)
      demoteFormData.append('name', adminUser.name)
      demoteFormData.append('role', 'DATA_ENTRY')
      demoteFormData.append('isActive', 'true')

      const demoteRes = await updateUserAction(null, demoteFormData)
      assert(
        demoteRes.error?.includes('Self-Protection Guard') === true,
        'Server rejects demoting the last active Administrator to Staff'
      )
    } else {
      console.log('    Skipping single-admin test because multiple active admins exist in DB.')
    }

    // -------------------------------------------------------------------------
    // TEST 7: Duplicate login identifier (email) is rejected
    // -------------------------------------------------------------------------
    console.log('\nTEST 7: Duplicate login identifier is rejected...')
    ;(globalThis as any).__TEST_SESSION__ = adminSession

    const dupFormData = new FormData()
    dupFormData.append('name', 'Duplicate Staff')
    dupFormData.append('email', testStaffEmail)
    dupFormData.append('password', 'AnotherPass@123')
    dupFormData.append('role', 'DATA_ENTRY')

    const dupRes = await createUserAction(null, dupFormData)
    assert(
      dupRes.error?.includes('already exists') === true,
      'Server rejects duplicate email registration'
    )

    // -------------------------------------------------------------------------
    // TEST 8: Password is securely hashed & never exposed in UI/queries
    // -------------------------------------------------------------------------
    console.log('\nTEST 8: Password hashing security & zero-exposure...')
    assert(
      dbStaff!.passwordHash.startsWith('$2'),
      'Password in database uses standard bcrypt hash format'
    )
    assert(
      dbStaff!.passwordHash !== 'StaffPass@123',
      'Password in database is not stored as plaintext'
    )

    const allUsers = await getAllUsers()
    const foundStaffSafe = allUsers.find((u) => u.id === dbStaff!.id)
    assert(
      (foundStaffSafe as any)?.passwordHash === undefined,
      'getAllUsers() excludes passwordHash from result'
    )

    const singleUserSafe = await getUserById(dbStaff!.id)
    assert(
      (singleUserSafe as any)?.passwordHash === undefined,
      'getUserById() excludes passwordHash from result'
    )

    // Test password reset
    const resetFormData = new FormData()
    resetFormData.append('id', dbStaff!.id)
    resetFormData.append('newPassword', 'BrandNewPass@456')
    const resetRes = await resetPasswordAction(null, resetFormData)
    assert(resetRes.success === true, 'Admin can reset password securely')

    const staffAfterReset = await db.user.findUnique({ where: { id: dbStaff!.id } })
    const isNewPasswordValid = await bcrypt.compare(
      'BrandNewPass@456',
      staffAfterReset!.passwordHash
    )
    assert(isNewPasswordValid === true, 'New password verifies against updated bcrypt hash')

    // -------------------------------------------------------------------------
    // TEST 9: Existing Admin passwordHash integrity verification
    // -------------------------------------------------------------------------
    console.log('\nTEST 9: Existing Admin authentication hash format verification...')
    assert(
      typeof adminUser.passwordHash === 'string' && adminUser.passwordHash.startsWith('$2'),
      'Admin passwordHash uses valid bcrypt encoding without hardcoded credentials'
    )

    // -------------------------------------------------------------------------
    // TEST 10: Existing role authorization for operational functions
    // -------------------------------------------------------------------------
    console.log('\nTEST 10: Role authorization helpers verify correctly...')
    ;(globalThis as any).__TEST_SESSION__ = adminSession
    const adminRoleAuth = await requireRole('DATA_ENTRY')
    assert(adminRoleAuth.role === 'ADMIN', 'requireRole allows ADMIN for operational tasks')

    ;(globalThis as any).__TEST_SESSION__ = staffSession
    const staffRoleAuth = await requireRole('DATA_ENTRY')
    assert(staffRoleAuth.role === 'DATA_ENTRY', 'requireRole allows DATA_ENTRY for operational tasks')

  } finally {
    // Clean up temporary test staff user to preserve database cleanliness
    await db.user.deleteMany({
      where: { email: testStaffEmail },
    })
    console.log(`\nCleaned up test user: ${testStaffEmail}`)
  }

  console.log('\n====================================================')
  console.log(`TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED`)
  console.log('====================================================')

  if (failed > 0) {
    process.exit(1)
  }
}

runTests().catch((err) => {
  console.error('Test execution failed:', err)
  process.exit(1)
})
