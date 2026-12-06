import { useEffect, useState } from 'react';
import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';

export interface CollaborativeDocState {
  ydoc: Y.Doc | null;
  isSynced: boolean;
}

/**
 * Yjs + IndexedDB tabanlı offline-first ve çakışmasız (CRDT)
 * BEP ve Klinik Notlar ortak düzenleme hook'u.
 */
export function useCollaborativeNotes(documentId: string | null): CollaborativeDocState {
  const [ydoc, setYdoc] = useState<Y.Doc | null>(null);
  const [isSynced, setIsSynced] = useState(false);

  useEffect(() => {
    if (!documentId) {
      setYdoc(null);
      setIsSynced(false);
      return;
    }

    const doc = new Y.Doc();
    const persistence = new IndexeddbPersistence(`bdmind-collab-${documentId}`, doc);

    persistence.on('synced', () => {
      setIsSynced(true);
    });

    setYdoc(doc);

    return () => {
      persistence.destroy();
      doc.destroy();
      setIsSynced(false);
    };
  }, [documentId]);

  return { ydoc, isSynced };
}
