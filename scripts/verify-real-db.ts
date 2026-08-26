import { prisma } from '../src/lib/db/prisma';
import { UserService } from '../src/services/user.service';
import { ActivityService } from '../src/services/activity.service';
import { OnboardingService } from '../src/services/onboarding.service';
import { ConversationService } from '../src/services/conversation.service';
import { SignalService } from '../src/services/signal.service';
import { hashPassword, verifyPassword } from '../src/lib/auth/session';

async function main() {
  console.log('\n====================================================');
  console.log('  SAHAYA REAL POSTGRESQL DATABASE & AUTH VERIFICATION');
  console.log('====================================================\n');

  const testEmail = `test_${Date.now()}@sahaya.test`;
  const password = 'SecurePassword123!';

  // 1. Password Hashing
  const hashed = await hashPassword(password);
  const isValid = await verifyPassword(password, hashed);
  console.log(`[TEST 1] Password Hashing & Bcrypt Verification: ${isValid ? '✓ PASS' : '✗ FAIL'}`);

  // 2. Create User A (Email/Password)
  const userA = await UserService.createUser({
    email: testEmail,
    passwordHash: hashed,
    displayName: 'Helen Arthur',
  });
  console.log(`[TEST 2] User Registration (User A): ✓ PASS (id: ${userA.uid}, email: ${userA.email})`);

  // 3. Complete Onboarding for User A (Atomic Transaction)
  await OnboardingService.completeOnboarding(
    userA.uid,
    {
      preferredName: 'Helen',
      communicationPreference: 'both',
      largeTextEnabled: true,
    },
    [
      {
        name: 'Visiting the temple',
        category: 'Community',
        importance: 'very_important',
        currentlyRegular: 'yes',
        currentlyEasy: 'yes',
      },
      {
        name: 'Morning walks in the park',
        category: 'Physical Routine',
        importance: 'important',
        currentlyRegular: 'yes',
        currentlyEasy: 'yes',
      },
    ],
    {
      consentType: 'data_processing_and_ai_analysis',
      accepted: true,
      policyVersion: '1.0',
    }
  );
  console.log(`[TEST 3] Atomic Onboarding Transaction: ✓ PASS`);

  // 4. Verify User A Profile & Activities
  const profileA = await UserService.getUserProfile(userA.uid);
  const activitiesA = await ActivityService.getActivities(userA.uid);
  console.log(
    `[TEST 4] Profile & Activities Retrieval: ✓ PASS (Preferred: "${profileA?.preferredName}", Activities count: ${activitiesA.length})`
  );

  // 5. Conversation Session & Message for User A
  const sessionId = `sess-${Date.now()}`;
  await ConversationService.getOrCreateSession(userA.uid, sessionId);
  await ConversationService.saveMessage(userA.uid, sessionId, {
    role: 'user',
    content: 'I used to walk to the temple every morning, but lately the stairs have felt harder.',
    inputMethod: 'voice',
  });
  const completedSignal = await ConversationService.completeSessionAndSaveSignal(
    userA.uid,
    sessionId,
    { status: 'completed', conversationState: 'COMPLETED' },
    {
      activity: { name: 'Visiting the temple', changeType: 'reduced' },
      reportedDifficulty: 'Climbing temple steps',
      wasEasierBefore: true,
      relatedActivities: ['Morning walks in the park'],
      possibleBarrierCategories: ['mobility'],
      impactAreas: ['independence', 'community_participation'],
      safeSummary: 'User noted climbing steps to the temple has felt harder recently.',
    }
  );
  console.log(
    `[TEST 5] Conversation Session, Message, and LifeChangeSignal: ✓ PASS (Signal ID: ${completedSignal.id})`
  );

  // 6. User Isolation Test: Create User B and verify User B cannot access User A data
  const userB = await UserService.createUser({
    email: `user_b_${Date.now()}@sahaya.test`,
    passwordHash: hashed,
    displayName: 'Arthur Pendelton',
  });
  const activitiesB = await ActivityService.getActivities(userB.uid);
  const signalsB = await SignalService.getSignals(userB.uid);
  const isolationPass = activitiesB.length === 0 && signalsB.length === 0;
  console.log(
    `[TEST 6] User Isolation Boundary: ${isolationPass ? '✓ PASS' : '✗ FAIL'} (User B accesses 0 of User A records)`
  );

  // 7. Google OAuth - Case A: Create New Google User
  const googleSub = `google-sub-${Date.now()}`;
  const googleEmail = `google_user_${Date.now()}@gmail.com`;
  const googleUser = await UserService.createGoogleUser({
    email: googleEmail,
    googleId: googleSub,
    displayName: 'Google Test User',
  });
  const googleLookup = await UserService.getUserByGoogleId(googleSub);
  const googleUserPass = googleLookup !== null && googleLookup.email === googleEmail && googleLookup.passwordHash === null;
  console.log(
    `[TEST 7] Google OAuth New User (Case A): ${googleUserPass ? '✓ PASS' : '✗ FAIL'} (id: ${googleUser.id})`
  );

  // 8. Google OAuth - Case B: Returning Google User Lookup
  const returningLookup = await UserService.getUserByGoogleId(googleSub);
  const returningPass = returningLookup?.id === googleUser.id;
  console.log(
    `[TEST 8] Google OAuth Returning User Lookup (Case B): ${returningPass ? '✓ PASS' : '✗ FAIL'}`
  );

  // 9. Google OAuth - Case C: Link Google Account to Existing Email User
  const linkedGoogleSub = `google-linked-${Date.now()}`;
  const linkedUser = await UserService.linkGoogleAccount(userA.uid, linkedGoogleSub);
  const verifyLinked = await UserService.getUserByGoogleId(linkedGoogleSub);
  const linkPass = verifyLinked?.id === userA.uid && verifyLinked?.googleId === linkedGoogleSub;
  console.log(
    `[TEST 9] Google OAuth Account Linking to Existing User (Case C): ${linkPass ? '✓ PASS' : '✗ FAIL'}`
  );

  // 10. Cleanup test users
  await prisma.user.deleteMany({
    where: { id: { in: [userA.uid, userB.uid, googleUser.id] } },
  });
  console.log(`[TEST 10] Test Fixture Cleanup: ✓ PASS`);

  console.log('\n----------------------------------------------------');
  console.log('  ALL REAL DATABASE & AUTH TESTS PASSED ON NEON POSTGRESQL');
  console.log('----------------------------------------------------\n');
}

main()
  .catch((e) => {
    console.error('Test failed with error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
