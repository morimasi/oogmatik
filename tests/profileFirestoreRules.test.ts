import { readFile } from 'node:fs/promises';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';

const projectId = 'demo-profile-rules';
const share = {
  ownerId: 'owner-1',
  ownerName: 'Öğretmen',
  recipientId: 'recipient-1',
  moduleType: 'overview',
  contentId: 'profile-1',
  permission: 'view',
  message: 'Profil özeti',
  createdAt: '2026-01-01T00:00:00.000Z',
  snapshot: {
    title: 'Profil Özeti',
    summary: 'Profil alanındaki genel içerik sayıları.',
    metrics: { totalStudents: 2, totalMaterials: 5 },
  },
};

let testEnv: RulesTestEnvironment | null = null;

/**
 * Bu testler Firestore emülatörü ister. Emülatör yoksa testler hata vermek yerine atlanır;
 * emülatörle çalıştırmak için:
 *   firebase emulators:exec --only firestore "npx vitest run tests/profileFirestoreRules.test.ts"
 */
beforeAll(async () => {
  const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
  try {
    testEnv = await initializeTestEnvironment({
      projectId,
      firestore: { rules },
    });
  } catch {
    testEnv = null;
    console.warn('[profileFirestoreRules] Firestore emülatörü yok; kural testleri atlandı.');
  }
});

beforeEach(async () => {
  if (!testEnv) return;
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'shared_profile_content/share-1'), share);
  });
});

afterAll(async () => {
  if (testEnv) await testEnv.cleanup();
});

const env = (): RulesTestEnvironment => {
  if (!testEnv) throw new Error('Firestore emülatörü hazır değil.');
  return testEnv;
};

const itRules = (name: string, fn: () => Promise<void>) =>
  it(name, async (ctx) => {
    if (!testEnv) ctx.skip();
    await fn();
  });

describe('profile Firestore rules', () => {
  itRules('limits shared content reads to its owner and recipient', async () => {
    await assertSucceeds(getDoc(doc(env().authenticatedContext('owner-1').firestore(), 'shared_profile_content/share-1')));
    await assertSucceeds(getDoc(doc(env().authenticatedContext('recipient-1').firestore(), 'shared_profile_content/share-1')));
    await assertFails(getDoc(doc(env().authenticatedContext('unrelated-user').firestore(), 'shared_profile_content/share-1')));
  });

  itRules('prevents a user from creating a share in another owner’s name', async () => {
    await assertFails(
      setDoc(
        doc(env().authenticatedContext('unrelated-user').firestore(), 'shared_profile_content/forged-share'),
        share
      )
    );
  });

  itRules('allows an owner to create a validated view-only snapshot', async () => {
    const ownerDb = env().authenticatedContext('owner-1').firestore();
    await assertSucceeds(setDoc(doc(ownerDb, 'shared_profile_content/valid-share'), share));
  });

  itRules('rejects edit permission and snapshot fields outside the aggregate allowlist', async () => {
    const ownerDb = env().authenticatedContext('owner-1').firestore();

    await assertFails(
      setDoc(doc(ownerDb, 'shared_profile_content/edit-share'), { ...share, permission: 'edit' })
    );
    await assertFails(
      setDoc(doc(ownerDb, 'shared_profile_content/unsafe-snapshot'), {
        ...share,
        snapshot: {
          title: 'Profil Özeti',
          summary: 'Özet',
          metrics: { studentName: 'Öğrenci', score: 90 },
        },
      })
    );
  });

  itRules('allows recipient read metadata but rejects changing the share permission', async () => {
    const recipientDb = env().authenticatedContext('recipient-1').firestore();
    const shareRef = doc(recipientDb, 'shared_profile_content/share-1');

    await assertSucceeds(updateDoc(shareRef, { readAt: '2026-01-02T00:00:00.000Z' }));
    await assertFails(updateDoc(shareRef, { permission: 'edit' }));
  });

  itRules('allows only the owner to create and read profile notes', async () => {
    const ownerDb = env().authenticatedContext('owner-1').firestore();
    const otherDb = env().authenticatedContext('unrelated-user').firestore();
    const ownerNoteRef = doc(ownerDb, 'users/owner-1/profile_notes/overview');
    const otherNoteRef = doc(otherDb, 'users/owner-1/profile_notes/overview');

    await assertSucceeds(setDoc(ownerNoteRef, { notes: ['Öğrencinin ilerlemesini takip et'] }));
    await assertSucceeds(getDoc(ownerNoteRef));
    await assertFails(getDoc(otherNoteRef));
    await assertFails(setDoc(doc(otherDb, 'users/owner-1/profile_notes/unknown'), { notes: [] }));
  });

  itRules('allows either participant to remove only their share record', async () => {
    const recipientDb = env().authenticatedContext('recipient-1').firestore();
    await assertSucceeds(deleteDoc(doc(recipientDb, 'shared_profile_content/share-1')));

    await env().withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'shared_profile_content/share-1'), share);
    });

    const unrelatedDb = env().authenticatedContext('unrelated-user').firestore();
    await assertFails(deleteDoc(doc(unrelatedDb, 'shared_profile_content/share-1')));
  });

  itRules('restricts saved assessment records to their owner, recipient, or assigned teacher', async () => {
    await env().withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, 'users/teacher-1'), { role: 'teacher' });
      await setDoc(doc(db, 'students/student-1'), {
        teacherId: 'teacher-1',
        assignedTeachers: ['teacher-1'],
      });
      await setDoc(doc(db, 'saved_assessments/owner-assessment'), {
        userId: 'owner-1',
        studentId: 'student-1',
        studentName: 'Ada',
        report: {},
      });
      await setDoc(doc(db, 'saved_assessments/shared-assessment'), {
        userId: 'owner-1',
        studentId: null,
        studentName: 'Anonim Öğrenci',
        sharedWith: 'recipient-1',
        report: {},
      });
    });

    await assertSucceeds(getDoc(doc(env().authenticatedContext('owner-1').firestore(), 'saved_assessments/owner-assessment')));
    await assertSucceeds(getDoc(doc(env().authenticatedContext('recipient-1').firestore(), 'saved_assessments/shared-assessment')));
    await assertSucceeds(getDoc(doc(env().authenticatedContext('teacher-1').firestore(), 'saved_assessments/owner-assessment')));
    await assertFails(getDoc(doc(env().authenticatedContext('unrelated-user').firestore(), 'saved_assessments/owner-assessment')));
    await assertFails(getDoc(doc(env().authenticatedContext('unrelated-user').firestore(), 'saved_assessments/shared-assessment')));
  });

  itRules('allows only the owner to create assessment records and the recipient to remove a shared copy', async () => {
    const ownerDb = env().authenticatedContext('owner-1').firestore();
    const unrelatedDb = env().authenticatedContext('unrelated-user').firestore();
    const recipientDb = env().authenticatedContext('recipient-1').firestore();

    await assertSucceeds(setDoc(doc(ownerDb, 'saved_assessments/new-assessment'), {
      userId: 'owner-1',
      studentId: null,
      studentName: 'Anonim Öğrenci',
      report: {},
    }));
    await assertFails(setDoc(doc(unrelatedDb, 'saved_assessments/forged-assessment'), {
      userId: 'owner-1',
      studentName: 'Ada',
      report: {},
    }));
    await assertFails(deleteDoc(doc(recipientDb, 'saved_assessments/shared-assessment')));
    await env().withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'saved_assessments/shared-assessment'), {
        userId: 'owner-1',
        sharedWith: 'recipient-1',
        studentName: 'Anonim Öğrenci',
        report: {},
      });
    });
    await assertSucceeds(deleteDoc(doc(recipientDb, 'saved_assessments/shared-assessment')));
    await assertFails(deleteDoc(doc(unrelatedDb, 'saved_assessments/new-assessment')));
  });

  itRules('allows assigned teacher queries limited to the requested student', async () => {
    await env().withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, 'users/teacher-1'), { role: 'teacher' });
      await setDoc(doc(db, 'students/student-1'), {
        teacherId: 'teacher-1',
        assignedTeachers: ['teacher-1'],
      });
      await setDoc(doc(db, 'saved_assessments/student-assessment'), {
        userId: 'owner-1',
        studentId: 'student-1',
        studentName: 'Ada',
        report: {},
      });
    });

    const teacherDb = env().authenticatedContext('teacher-1').firestore();
    const result = await getDocs(query(collection(teacherDb, 'saved_assessments'), where('studentId', '==', 'student-1')));
    expect(result.docs.map((snapshot) => snapshot.id)).toEqual(['student-assessment']);
  });
});
