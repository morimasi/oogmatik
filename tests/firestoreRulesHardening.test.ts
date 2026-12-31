import { readFile } from 'node:fs/promises';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

/**
 * Mesaj ve workbook kuralları için davranış testleri (Firestore emülatörü gerekir).
 *   npm run test:rules
 */

const projectId = 'demo-hardening-rules';

let testEnv: RulesTestEnvironment | null = null;

beforeAll(async () => {
  const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
  try {
    testEnv = await initializeTestEnvironment({ projectId, firestore: { rules } });
  } catch {
    testEnv = null;
    console.warn('[firestoreRulesHardening] Firestore emülatörü yok; kural testleri atlandı.');
  }
});

beforeEach(async () => {
  if (!testEnv) return;
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'users/teacher-1'), { role: 'teacher' });
    await setDoc(doc(db, 'users/teacher-2'), { role: 'teacher' });
    await setDoc(doc(db, 'users/admin-1'), { role: 'admin' });
    await setDoc(doc(db, 'users/student-1'), { role: 'student' });
    await setDoc(doc(db, 'users/parent-1'), { role: 'parent' });
    await setDoc(doc(db, 'students/student-1'), {
      teacherId: 'teacher-1',
      assignedTeachers: ['teacher-1'],
    });
    await setDoc(doc(db, 'students/student-2'), {
      teacherId: 'teacher-2',
      assignedTeachers: ['teacher-2'],
    });
    await setDoc(doc(db, 'messages/student-message'), {
      senderId: 'teacher-1',
      senderName: 'Öğretmen Bir',
      senderRole: 'teacher',
      studentId: 'student-1',
      text: 'Merhaba',
      isRead: false,
      readBy: ['teacher-1'],
    });
    await setDoc(doc(db, 'workbooks/workbook-1'), { userId: 'teacher-1', title: 'Defter' });
    await setDoc(doc(db, 'workbook_pages/page-1'), { userId: 'teacher-1', content: 'Sayfa' });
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

const dbFor = (uid: string) => env().authenticatedContext(uid).firestore();

describe('messages Firestore rules', () => {
  itRules('allows a teacher to broadcast a global announcement', async () => {
    await assertSucceeds(
      setDoc(doc(dbFor('teacher-1'), 'messages/global-1'), {
        senderId: 'teacher-1',
        senderName: 'Öğretmen Bir',
        senderRole: 'teacher',
        isGlobal: true,
        text: 'Duyuru',
        isRead: false,
        readBy: ['teacher-1'],
      })
    );
  });

  itRules('blocks students and parents from creating global announcements', async () => {
    await assertFails(
      setDoc(doc(dbFor('student-1'), 'messages/global-student'), {
        senderId: 'student-1',
        senderRole: 'teacher',
        isGlobal: true,
        text: 'Duyuru',
      })
    );
    await assertFails(
      setDoc(doc(dbFor('parent-1'), 'messages/global-parent'), {
        senderId: 'parent-1',
        senderRole: 'teacher',
        isGlobal: true,
        text: 'Duyuru',
      })
    );
  });

  itRules('allows an assigned teacher to send a student-context message', async () => {
    await assertSucceeds(
      setDoc(doc(dbFor('teacher-1'), 'messages/student-msg-1'), {
        senderId: 'teacher-1',
        senderName: 'Öğretmen Bir',
        senderRole: 'teacher',
        studentId: 'student-1',
        text: 'Merhaba',
        isRead: false,
        readBy: ['teacher-1'],
      })
    );
  });

  itRules('blocks an unassigned teacher from sending to another teacher’s student', async () => {
    await assertFails(
      setDoc(doc(dbFor('teacher-2'), 'messages/student-msg-2'), {
        senderId: 'teacher-2',
        senderName: 'Öğretmen İki',
        senderRole: 'teacher',
        studentId: 'student-1',
        text: 'Yetkisiz',
      })
    );
  });

  itRules('allows a student to send to their own chat and blocks other chats', async () => {
    await assertSucceeds(
      setDoc(doc(dbFor('student-1'), 'messages/student-own'), {
        senderId: 'student-1',
        senderName: 'Öğrenci',
        senderRole: 'student',
        studentId: 'student-1',
        text: 'Merhaba öğretmenim',
      })
    );
    await assertFails(
      setDoc(doc(dbFor('student-1'), 'messages/student-other'), {
        senderId: 'student-1',
        senderRole: 'student',
        studentId: 'student-2',
        text: 'Başka öğrenci',
      })
    );
  });

  itRules('allows a direct participant message and blocks forged senders', async () => {
    await assertSucceeds(
      setDoc(doc(dbFor('teacher-1'), 'messages/direct-1'), {
        senderId: 'teacher-1',
        senderRole: 'teacher',
        participantIds: ['teacher-1', 'teacher-2'],
        text: 'Merhaba',
      })
    );
    await assertFails(
      setDoc(doc(dbFor('teacher-2'), 'messages/direct-forged'), {
        senderId: 'teacher-1',
        participantIds: ['teacher-1', 'teacher-2'],
        text: 'Sahte',
      })
    );
  });

  itRules('lets the assigned teacher read and update read-state only', async () => {
    const teacherDb = dbFor('teacher-1');
    await assertSucceeds(getDoc(doc(teacherDb, 'messages/student-message')));
    await assertSucceeds(
      updateDoc(doc(teacherDb, 'messages/student-message'), { isRead: true, readBy: ['teacher-1', 'student-1'] })
    );
    await assertFails(updateDoc(doc(teacherDb, 'messages/student-message'), { text: 'Değiştirildi' }));
  });

  itRules('blocks an unassigned teacher from reading the student chat', async () => {
    await assertFails(getDoc(doc(dbFor('teacher-2'), 'messages/student-message')));
  });

  itRules('lets the student read and mark their own chat as read', async () => {
    const studentDb = dbFor('student-1');
    await assertSucceeds(getDoc(doc(studentDb, 'messages/student-message')));
    await assertSucceeds(
      updateDoc(doc(studentDb, 'messages/student-message'), { isRead: true, readBy: ['teacher-1', 'student-1'] })
    );
  });

  itRules('blocks deleting another user’s message', async () => {
    await assertFails(deleteDoc(doc(dbFor('teacher-2'), 'messages/student-message')));
    await assertSucceeds(deleteDoc(doc(dbFor('teacher-1'), 'messages/student-message')));
  });
});

describe('workbook Firestore rules', () => {
  itRules('allows creating a workbook only under own userId', async () => {
    await assertSucceeds(
      setDoc(doc(dbFor('teacher-1'), 'workbooks/own-workbook'), { userId: 'teacher-1', title: 'Defter' })
    );
    await assertFails(
      setDoc(doc(dbFor('teacher-2'), 'workbooks/forged-workbook'), { userId: 'teacher-1', title: 'Sahte' })
    );
  });

  itRules('restricts workbook reads to its owner and admin', async () => {
    await assertSucceeds(getDoc(doc(dbFor('teacher-1'), 'workbooks/workbook-1')));
    await assertSucceeds(getDoc(doc(dbFor('admin-1'), 'workbooks/workbook-1')));
    await assertFails(getDoc(doc(dbFor('teacher-2'), 'workbooks/workbook-1')));
  });

  itRules('does not let a user transfer workbook ownership', async () => {
    await assertFails(
      updateDoc(doc(dbFor('teacher-1'), 'workbooks/workbook-1'), { userId: 'teacher-2' })
    );
  });

  itRules('allows creating a workbook page only under own userId', async () => {
    await assertSucceeds(
      setDoc(doc(dbFor('teacher-1'), 'workbook_pages/own-page'), { userId: 'teacher-1', content: 'a' })
    );
    await assertFails(
      setDoc(doc(dbFor('teacher-2'), 'workbook_pages/forged-page'), { userId: 'teacher-1', content: 'a' })
    );
  });

  itRules('restricts workbook page reads to its owner', async () => {
    await assertSucceeds(getDoc(doc(dbFor('teacher-1'), 'workbook_pages/page-1')));
    await assertSucceeds(getDoc(doc(dbFor('admin-1'), 'workbook_pages/page-1')));
    await assertFails(getDoc(doc(dbFor('teacher-2'), 'workbook_pages/page-1')));
  });
});
