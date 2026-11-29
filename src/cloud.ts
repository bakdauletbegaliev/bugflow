import { initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { firebaseConfig, useEmulators } from "./config";
import type { Draft, Ticket } from "./model";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const store = getFirestore(app);
if (useEmulators) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(store, "127.0.0.1", 8185);
}
export type Account = { uid: string; email: string | null };
export const watchAccount = (listener: (user: Account | null) => void) =>
  onAuthStateChanged(auth, (user) =>
    listener(user ? { uid: user.uid, email: user.email } : null),
  );
export const logIn = (email: string, password: string, create: boolean) =>
  create
    ? createUserWithEmailAndPassword(auth, email, password)
    : signInWithEmailAndPassword(auth, email, password);
export const logOut = () => signOut(auth);

export function watchTickets(
  uid: string,
  receive: (tickets: Ticket[]) => void,
  fail: () => void,
) {
  return onSnapshot(
    collection(store, "users", uid, "tickets"),
    (snapshot) => {
      receive(
        snapshot.docs.map((row) => {
          const data = row.data({ serverTimestamps: "estimate" });
          return {
            id: row.id,
            title: data.title,
            description: data.description,
            status: data.status,
            priority: data.priority,
            area: data.area,
            createdAt: data.createdAt.toMillis(),
            updatedAt: data.updatedAt.toMillis(),
          };
        }),
      );
    },
    fail,
  );
}
export async function changeCloud(
  uid: string,
  id: string | null,
  change: Partial<Draft> | null,
) {
  const tickets = collection(store, "users", uid, "tickets");
  if (id === null && change) {
    await addDoc(tickets, {
      ...change,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else if (id !== null) {
    const ref = doc(tickets, id);
    if (change)
      await updateDoc(ref, { ...change, updatedAt: serverTimestamp() });
    else await deleteDoc(ref);
  }
}
