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

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: { rules },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'shared_profile_content/share-1'), share);
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe('profile Firestore rules', () => {
  it('limits shared content reads to its owner and recipient', async () => {
    await assertSucceeds(getDoc(doc(testEnv.authenticatedContext('owner-1').firestore(), 'shared_profile_content/share-1')));
    await assertSucceeds(getDoc(doc(testEnv.authenticatedContext('recipient-1').firestore(), 'shared_profile_content/share-1')));
    await assertFails(getDoc(doc(testEnv.authenticatedContext('unrelated-user').firestore(), 'shared_profile_content/share-1')));
  });

  it('prevents a user from creating a share in another owner’s name', async () => {
    await assertFails(
      setDoc(
        doc(testEnv.authenticatedContext('unrelated-user').firestore(), 'shared_profile_content/forged-share'),
        share
      )
    );
  });

  it('allows an owner to create a validated view-only snapshot', async () => {
    const ownerDb = testEnv.authenticatedContext('owner-1').firestore();
    await assertSucceeds(setDoc(doc(ownerDb, 'shared_profile_content/valid-share'), share));
  });

  it('rejects edit permission and snapshot fields outside the aggregate allowlist', async () => {
    const ownerDb = testEnv.authenticatedContext('owner-1').firestore();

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

  it('allows recipient read metadata but rejects changing the share permission', async () => {
    const recipientDb = testEnv.authenticatedContext('recipient-1').firestore();
    const shareRef = doc(recipientDb, 'shared_profile_content/share-1');

    await assertSucceeds(updateDoc(shareRef, { readAt: '2026-01-02T00:00:00.000Z' }));
    await assertFails(updateDoc(shareRef, { permission: 'edit' }));
  });

  it('allows only the owner to create and read profile notes', async () => {
    const ownerDb = testEnv.authenticatedContext('owner-1').firestore();
    const otherDb = testEnv.authenticatedContext('unrelated-user').firestore();
    const ownerNoteRef = doc(ownerDb, 'users/owner-1/profile_notes/overview');
    const otherNoteRef = doc(otherDb, 'users/owner-1/profile_notes/overview');

    await assertSucceeds(setDoc(ownerNoteRef, { notes: ['Öğrencinin ilerlemesini takip et'] }));
    await assertSucceeds(getDoc(ownerNoteRef));
    await assertFails(getDoc(otherNoteRef));
    await assertFails(setDoc(doc(otherDb, 'users/owner-1/profile_notes/unknown'), { notes: [] }));
  });

  it('allows either participant to remove only their share record', async () => {
    const recipientDb = testEnv.authenticatedContext('recipient-1').firestore();
    await assertSucceeds(deleteDoc(doc(recipientDb, 'shared_profile_content/share-1')));

    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'shared_profile_content/share-1'), share);
    });

    const unrelatedDb = testEnv.authenticatedContext('unrelated-user').firestore();
    await assertFails(deleteDoc(doc(unrelatedDb, 'shared_profile_content/share-1')));
  });

  it('restricts saved assessment records to their owner, recipient, or assigned teacher', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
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

    await assertSucceeds(getDoc(doc(testEnv.authenticatedContext('owner-1').firestore(), 'saved_assessments/owner-assessment')));
    await assertSucceeds(getDoc(doc(testEnv.authenticatedContext('recipient-1').firestore(), 'saved_assessments/shared-assessment')));
    await assertSucceeds(getDoc(doc(testEnv.authenticatedContext('teacher-1').firestore(), 'saved_assessments/owner-assessment')));
    await assertFails(getDoc(doc(testEnv.authenticatedContext('unrelated-user').firestore(), 'saved_assessments/owner-assessment')));
    await assertFails(getDoc(doc(testEnv.authenticatedContext('unrelated-user').firestore(), 'saved_assessments/shared-assessment')));
  });

  it('allows only the owner to create assessment records and the recipient to remove a shared copy', async () => {
    const ownerDb = testEnv.authenticatedContext('owner-1').firestore();
    const unrelatedDb = testEnv.authenticatedContext('unrelated-user').firestore();
    const recipientDb = testEnv.authenticatedContext('recipient-1').firestore();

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
    await testEnv.withSecurityRulesDisabled(async (context) => {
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

  it('allows assigned teacher queries limited to the requested student', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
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

    const teacherDb = testEnv.authenticatedContext('teacher-1').firestore();
    const result = await getDocs(query(collection(teacherDb, 'saved_assessments'), where('studentId', '==', 'student-1')));
    expect(result.docs.map((snapshot) => snapshot.id)).toEqual(['student-assessment']);
  });
});
